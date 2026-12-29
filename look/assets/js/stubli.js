/* Stubli theme: folder tabs, carousel, content notes, click-to-play video,
 * and the "from your own Stubli" address form. No dependencies. */
( function () {
	'use strict';
	var T = window.stubliText || {};
	var store = {
		get: function ( k ) { try { return localStorage.getItem( k ); } catch ( e ) { return null; } },
		set: function ( k, v ) { try { localStorage.setItem( k, v ); } catch ( e ) {} }
	};

	/* Coming back with the browser's Back button, Safari can show the page as it
	   was before. When you're signed in, reload it so changes from the app show. */
	window.addEventListener( 'pageshow', function ( e ) { if ( e.persisted && document.body && document.body.classList.contains( 'logged-in' ) ) { location.reload(); } } );

	/* Folder tabs (0.2.146, Celestine 18 Dec): every tab writes out its name, so on a phone the row can be wider than
	   the screen. It slides sideways, with a soft fade on the side where more tabs wait, and the open tab starts in view.
	   Since 0.2.149 (Celestine 20 Dec: "the favourites tab is not visible"): a row that only just overflows draws its tabs
	   a little closer (is-snug); when it still doesn't fit, a round arrow sits on each side where more tabs wait, and a
	   mouse wheel slides the row. The arrows are for pointer and touch only: the tabs are links the keyboard reaches.
	   The reading mode is the owner's choice only: no "Aa" switch, and a visitor's saved choice is ignored. */
	document.querySelectorAll( '[data-st-tabs]' ).forEach( function ( row ) {
		var box = document.createElement( 'div' );
		box.className = 'st-tabs-box'; row.parentNode.insertBefore( box, row ); box.appendChild( row );
		[ -1, 1 ].forEach( function ( dir ) {
			var b = document.createElement( 'button' );
			b.type = 'button'; b.className = 'st-tabs-more ' + ( dir < 0 ? 'is-start' : 'is-end' ); b.tabIndex = -1; b.setAttribute( 'aria-hidden', 'true' );
			b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="' + ( dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 6l6 6-6 6' ) + '"/></svg>';
			b.addEventListener( 'click', function () { row.scrollBy( { left: dir * Math.max( 120, row.clientWidth * 0.7 ), behavior: 'smooth' } ); } );
			box.appendChild( b );
		} );
		function fit() {
			row.classList.remove( 'is-snug' );
			if ( row.scrollWidth > row.clientWidth + 1 ) { row.classList.add( 'is-snug' ); }
		}
		function edges() {
			var more = row.scrollWidth - row.clientWidth;
			var s = more > 1 && row.scrollLeft > 1, e = more > 1 && row.scrollLeft < more - 1;
			row.classList.toggle( 'is-more-start', s ); row.classList.toggle( 'is-more-end', e );
			box.classList.toggle( 'is-more-start', s ); box.classList.toggle( 'is-more-end', e );
		}
		fit();
		var on = row.querySelector( '.st-tab.is-active' );
		if ( on && row.scrollWidth > row.clientWidth ) {
			var r = on.getBoundingClientRect(), rb = row.getBoundingClientRect();
			if ( r.right > rb.right || r.left < rb.left ) { row.scrollLeft += r.left - rb.left - ( rb.width - r.width ) / 2; }
		}
		edges();
		row.addEventListener( 'scroll', edges, { passive: true } );
		row.addEventListener( 'wheel', function ( ev ) {
			if ( ev.ctrlKey || Math.abs( ev.deltaX ) >= Math.abs( ev.deltaY ) ) { return; }
			var more = row.scrollWidth - row.clientWidth;
			if ( more <= 1 || ( ev.deltaY < 0 && row.scrollLeft <= 0 ) || ( ev.deltaY > 0 && row.scrollLeft >= more - 1 ) ) { return; }
			ev.preventDefault(); row.scrollLeft += ev.deltaMode === 1 ? ev.deltaY * 16 : ev.deltaY;
		}, { passive: false } );
		window.addEventListener( 'resize', function () { fit(); edges(); } );
	} );

	/* Videos: tap to play, with sound. Nothing downloads before the tap. */
	document.addEventListener( 'click', function ( e ) {
		// Only a photo post's own video file; YouTube and Vimeo boxes are handled further down.
		var b = e.target.closest( '.st-play[data-st-video]' );
		if ( ! b ) { return; }
		var v = document.createElement( 'video' ), img = b.querySelector( 'img' );
		v.controls = true; v.playsInline = true; v.setAttribute( 'playsinline', '' ); v.preload = 'auto';
		if ( img ) { v.poster = img.currentSrc || img.src; if ( img.naturalWidth ) { v.style.aspectRatio = img.naturalWidth + ' / ' + img.naturalHeight; } }
		if ( b.getAttribute( 'data-label' ) ) { v.setAttribute( 'aria-label', b.getAttribute( 'data-label' ) ); }
		var src = document.createElement( 'source' ); src.src = b.getAttribute( 'data-st-video' ); src.type = b.getAttribute( 'data-type' ) || 'video/mp4';
		v.appendChild( src ); v.className = 'st-video-file';
		b.parentNode.replaceChild( v, b );
		v.focus();
		var p = v.play(); if ( p && p.catch ) { p.catch( function () {} ); }
	} );

	/* Get started guide: one step at a time; the address keeps the step, so Back works. */
	var gs = document.querySelector( '[data-st-gs]' );
	if ( gs ) {
		var steps = gs.querySelectorAll( '[data-gs-step]' ), prog = gs.querySelector( '[data-gs-progress]' );
		var names = { 1: T.gs1 || 'A home', 2: T.gs2 || 'Connect', 3: T.gs3 || 'Your Stubli' };
		gs.classList.add( 'is-live' );
		// Remembered on this device only: the step you reached, and a friend's invite.
		var mem = { get: function ( k ) { try { return localStorage.getItem( k ); } catch ( e ) { return null; } }, set: function ( k, v ) { try { localStorage.setItem( k, v ); } catch ( e ) {} } };
		var invite = null;
		try { invite = JSON.parse( mem.get( 'stubli-gs-invite' ) || 'null' ); } catch ( e ) { invite = null; }
		if ( invite && ( ! invite.url || Date.now() - ( invite.at || 0 ) > 30 * 864e5 ) ) { invite = null; }
		var keepInvite = function ( url, from ) {
			url = String( url || '' ).trim();
			if ( ! /^https?:\/\//i.test( url ) ) { url = 'https://' + url; }
			var u; try { u = new URL( url ); } catch ( e ) { return false; }
			if ( u.hostname.indexOf( '.' ) < 1 || ! u.searchParams.get( 't' ) ) { return false; }
			invite = { url: u.href, from: String( from || '' ).slice( 0, 60 ) || u.hostname, at: Date.now() };
			mem.set( 'stubli-gs-invite', JSON.stringify( invite ) );
			return true;
		};
		// Arriving from a friend's invite page: keep the invite, and start at the first screen.
		try {
			var qs = new URLSearchParams( location.search );
			if ( qs.get( 'invite' ) && keepInvite( qs.get( 'invite' ), qs.get( 'from' ) ) ) { history.replaceState( null, '', location.pathname + '#gs-start' ); }
			// "Tell a friend about Stubli" (0.53.0): ?friend=Zoë greets them by the friend's first name. Text only, nothing kept.
			var fr = String( qs.get( 'friend' ) || '' ).replace( /[<>]/g, '' ).trim().slice( 0, 40 ), fb = gs.querySelector( '[data-gs-friend]' );
			if ( fr && fb && ! qs.get( 'invite' ) ) { fb.textContent = ( T.friendBy || '%s thinks you\'d like Stubli' ).replace( '%s', fr ); fb.hidden = false; }
		} catch ( e ) {}
		var paintInvite = function () {
			var box = gs.querySelector( '[data-gs-invited]' ), h = gs.querySelector( '[data-gs-invited-h]' ), pick = gs.querySelector( '[data-gs-invite-pick]' );
			if ( ! box ) { return; }
			box.hidden = ! invite;
			if ( invite ) {
				h.textContent = ( T.invitedBy || '%s invited you' ).replace( '%s', invite.from );
				if ( pick ) { pick.hidden = true; }
			}
		};
		// Where a step can be picked up again later. Making your Stubli (doing) isn't: coming back opens Connect.
		// Anything else (the questions this page asked before theme 0.2.159: home, likes, colour) opens the first screen.
		var where = { start: 1, host: 1, check: 1, noplugins: 1, connect: 2, install: 2, setup: 3, invite: 3, ready: 3 };
		var firstOf = { 1: 'start', 2: 'connect' };
		var show = function ( focus ) {
			var id = ( location.hash || '' ).replace( '#gs-', '' ), cur = gs.querySelector( '[data-gs-step="' + id + '"]' ) || gs.querySelector( '[data-gs-step="start"]' );
			steps.forEach( function ( s ) { s.hidden = s !== cur; } );
			if ( focus ) { cur.classList.remove( 'is-in' ); void cur.offsetWidth; cur.classList.add( 'is-in' ); }
			var n = +cur.getAttribute( 'data-gs-n' );
			var sid = cur.getAttribute( 'data-gs-step' );
			// Making your Stubli needs the key from the Approve screen: without it (a reload, Back, a bookmark) go to Connect.
			if ( 'doing' === sid && ! gs.hasAttribute( 'data-gs-running' ) ) { history.replaceState( null, '', location.pathname + '#gs-connect' ); return show( focus ); }
			gs.setAttribute( 'data-at', sid ); document.documentElement.setAttribute( 'data-gs-at', sid );
			if ( where[ sid ] ) { mem.set( 'stubli-gs-step', sid ); }
			paintInvite();
			var ibox = gs.querySelector( '[data-gs-invited]' );
			if ( ibox && 'start' !== sid ) { ibox.hidden = true; }
			var fbx = gs.querySelector( '[data-gs-friend]' ); if ( fbx && fbx.textContent ) { fbx.hidden = 'start' !== sid || ! ( ibox && ibox.hidden ); }
			if ( ! n ) {
				prog.hidden = true;
				if ( focus ) { var h0 = cur.querySelector( 'h2' ); h0.setAttribute( 'tabindex', '-1' ); h0.focus(); }
				return;
			}
			// A wizard stepper: four numbered stops (✓ when done) and "Step 2 of 4 · name".
			// Numbers, not a thin slideshow bar: people swiped sideways when it looked like stories.
			prog.hidden = false;
			prog.innerHTML = '';
			var list = document.createElement( 'ol' ); list.className = 'st-gs-list';
			[ 1, 2, 3 ].forEach( function ( k ) {
				var li = document.createElement( 'li' );
				li.className = k < n ? 'is-done' : ( k === n ? 'is-now' : '' );
				if ( k === n ) { li.setAttribute( 'aria-current', 'step' ); }
				// Steps already done can be tapped to go back to them.
				var mark = document.createElement( k < n ? 'a' : 'span' ); mark.className = 'st-gs-mark'; mark.textContent = k < n ? '✓' : String( k );
				var nm = document.createElement( 'span' ); nm.className = 'st-gs-name'; nm.textContent = names[ k ];
				if ( k < n ) { mark.href = '#gs-' + firstOf[ k ]; mark.setAttribute( 'aria-label', ( T.backTo || 'Back to step %1$s: %2$s' ).replace( '%1$s', k ).replace( '%2$s', names[ k ] ) ); nm.hidden = true; } else { mark.setAttribute( 'aria-hidden', 'true' ); }
				li.appendChild( mark ); li.appendChild( nm );
				list.appendChild( li );
			} );
			var now = document.createElement( 'p' ); now.className = 'st-gs-now';
			now.textContent = ( T.stepOf || 'Step %1$s of 3' ).replace( '%1$s', n ) + ' · ' + names[ n ];
			prog.appendChild( list ); prog.appendChild( now );
			if ( focus ) { var h = cur.querySelector( 'h2' ); h.setAttribute( 'tabindex', '-1' ); h.focus(); 
				// Past the green bar or not at all: never a sliver of it at the top.
				var to = Math.max( 0, gs.getBoundingClientRect().top + window.scrollY - 80 ), bar = document.querySelector( 'header' ), end = bar ? bar.getBoundingClientRect().bottom + window.scrollY : 0;
				window.scrollTo( 0, to > 0 && to < end ? Math.ceil( end ) : to ); }
		};
		var resumed = gs.querySelector( '[data-gs-resumed]' );
		window.addEventListener( 'hashchange', function () { if ( /^#gs-/.test( location.hash ) || ! location.hash ) { if ( resumed ) { resumed.hidden = true; } show( true ); } } );
		// Older links from the welcome page (?have=yes|no): skip the first question.
		try { var have = new URLSearchParams( location.search ).get( 'have' ); if ( ! location.hash && ( 'yes' === have || 'no' === have ) ) { history.replaceState( null, '', '#gs-' + ( 'yes' === have ? 'connect' : 'host' ) ); } } catch ( e ) {}
		// Coming back later: open where you stopped, with a way to start again.
		try {
			var saved = mem.get( 'stubli-gs-step' );
			if ( ! location.hash && ! /[?&]gs=/.test( location.search ) && saved && where[ saved ] && 'start' !== saved ) { history.replaceState( null, '', '#gs-' + saved ); if ( resumed ) { resumed.hidden = false; } }
		} catch ( e ) {}
		var restart = gs.querySelector( '[data-gs-restart]' );
		if ( restart ) { restart.addEventListener( 'click', function () { mem.set( 'stubli-gs-step', 'start' ); } ); }
		show( false );
		// A trip outside Stubli (WordPress.com, their own site, the app): remember that we sent them, and say
		// "Welcome back" however they return: the Back button, a reload, or from another app or tab.
		var leave = function () { var at = gs.getAttribute( 'data-at' ) || ''; mem.set( 'stubli-gs-away', at ); if ( 'host' === at ) { mem.set( 'stubli-gs-wpcom', '1' ); } };
		var welcomeBack = function () {
			var away = mem.get( 'stubli-gs-away' );
			if ( ! away ) { return; }
			mem.set( 'stubli-gs-away', '' );
			if ( away !== gs.getAttribute( 'data-at' ) ) { return; }
			if ( resumed ) { resumed.hidden = false; }
			// Back from WordPress.com: "I'm back, my site is ready" is the button to tap now.
			var go = 'host' === away && gs.querySelector( '[data-gs-host-go]' );
			if ( go ) { go.classList.add( 'is-back' ); }
		};
		gs.querySelectorAll( '[data-gs-leaves]' ).forEach( function ( a ) { a.addEventListener( 'click', leave ); } );
		window.addEventListener( 'pageshow', welcomeBack );
		document.addEventListener( 'visibilitychange', function () { if ( 'visible' === document.visibilityState ) { welcomeBack(); } } );
		// The browser jumps to #gs-… on load, past the checklist and any invite or welcome-back note: start at the top instead.
		window.addEventListener( 'load', function () { if ( /^#gs-/.test( location.hash ) ) { window.scrollTo( 0, 0 ); setTimeout( function () { window.scrollTo( 0, 0 ); }, 60 ); } } );
		var invForm = gs.querySelector( '[data-gs-invite-form]' );
		if ( invForm ) {
			invForm.addEventListener( 'submit', function ( e ) {
				e.preventDefault();
				var err = invForm.querySelector( '.st-error' );
				if ( ! keepInvite( invForm.link.value ) ) { err.textContent = T.badInvite || 'That doesn\'t look like an invite link. It looks like theirname.com/invite/?t=… Ask your friend to send it again if you can\'t find it.'; err.hidden = false; invForm.link.focus(); return; }
				err.hidden = true;
				location.hash = '#gs-start';
			} );
		}
		// "Type your address" → open that page on the visitor's own WordPress.
		gs.querySelectorAll( '[data-gs-site]' ).forEach( function ( f ) {
			f.addEventListener( 'submit', function ( e ) {
				e.preventDefault();
				var err = f.querySelector( '.st-error' ), v = ( f.addr.value || '' ).trim();
				if ( ! /^https?:\/\//i.test( v ) ) { v = 'https://' + v; }
				var u;
				try { u = new URL( v ); } catch ( x ) { u = null; }
				if ( ! u || u.hostname.indexOf( '.' ) < 1 ) { err.textContent = T.badAddress || 'That doesn\'t look like a web address. Try something like yourname.com.'; err.hidden = false; f.addr.focus(); return; }
				err.hidden = true;
				var base = u.origin + u.pathname.replace( /\/(wp-admin|wp-login\.php|app).*$/, '' ).replace( /\/+$/, '' );
				var path = f.getAttribute( 'data-path' );
				// Opening the setup: the friend's invite comes along, so the setup can use it.
				if ( invite && 0 === path.indexOf( 'app/' ) ) { path = 'app/?stubli_invite=' + encodeURIComponent( invite.url ) + path.slice( 4 ); }
				window.open( base + '/' + path, '_blank', 'noopener' );
			} );
		} );
		// Ask the address once, then link to Stubli on that site's own plugin screen
		// and notice by itself when Stubli has arrived.
		var wp = gs.querySelector( '[data-gs-wpcom]' );
		var siteOf = function ( v ) {
			v = String( v || '' ).trim();
			if ( ! v ) { return null; }
			if ( ! /^https?:\/\//i.test( v ) ) { v = 'https://' + v; }
			var u; try { u = new URL( v ); } catch ( x ) { return null; }
			if ( u.hostname.indexOf( '.' ) < 1 ) { return null; }
			return { host: u.hostname.replace( /^www\./, '' ), base: u.protocol + '//' + u.host + u.pathname.replace( /\/(wp-admin|wp-login\.php|app).*$/, '' ).replace( /\/+$/, '' ) };
		};
		var savedSite = siteOf( mem.get( 'stubli-gs-site' ) );
		if ( savedSite ) { gs.querySelectorAll( '[data-gs-site] input[name="addr"]' ).forEach( function ( i ) { if ( ! i.value ) { i.value = savedSite.host; } } ); }

		// name.wordpress.com sends visitors on to the site's real address once it can take plugins, and a browser may
		// not follow that from here. WordPress.com's public list knows the real address, so ask it first.
		// A site that never answers must not leave the page waiting: give up after ms.
		var fetchIn = function ( url, ms ) {
			var ctl = window.AbortController ? new AbortController() : null, t = ctl && setTimeout( function () { ctl.abort(); }, ms );
			return fetch( url, { credentials: 'omit', signal: ctl ? ctl.signal : undefined } ).then( function ( r ) { return r.json().then( function ( j ) { clearTimeout( t ); if ( ! r.ok ) { throw new Error( r.status ); } return j; } ); } );
		};
		// People see the address they typed, also when the site really lives at another one.
		var shownHost = function ( s ) { try { var m = JSON.parse( mem.get( 'stubli-gs-shown' ) || 'null' ); if ( m && m.base === s.base && m.host ) { return m.host; } } catch ( e ) {} return s.host; };
		// WordPress.com: by its address, or because we sent them there to make it.
		var atWpcom = function ( s ) { return /\.(wordpress|wpcomstaging)\.com$/i.test( s.host ) || !! mem.get( 'stubli-gs-wpcom' ); };
		var realSite = function ( s ) {
			if ( ! /\.wordpress\.com$/i.test( s.host ) ) { return Promise.resolve( s ); }
			return fetchIn( 'https://public-api.wordpress.com/rest/v1.1/sites/' + encodeURIComponent( s.host ) + '?fields=URL', 5000 ).then( function ( j ) {
				var t = /^https:\/\//.test( ( j && j.URL ) || '' ) ? siteOf( j.URL ) : null;
				if ( t && t.base !== s.base ) { mem.set( 'stubli-gs-shown', JSON.stringify( { base: t.base, host: s.host } ) ); }
				return t || s;
			} ).catch( function () { return s; } );
		};

		/* Stubli Setup (theme 0.2.144; home first since 0.2.159, Celestine 29 Dec): the person's own site is connected
		   once with WordPress's Approve screen (application passwords, WordPress 5.6+) and this page adds Stubli from
		   WordPress.org, switches it on and deletes its key. The app then asks name, likes and colour. Someone who
		   answered those here before 0.2.159 still has them on this device (stubli-gs-me): they are saved too.
		   The key lives in this page's memory only, never in storage, and stubli.app's server never uses it. */
		var me = { name: '', likes: [], colour: 'moss', photo: '' };
		try { var m0 = JSON.parse( mem.get( 'stubli-gs-me' ) || 'null' ); if ( m0 && 'object' === typeof m0 ) { me.name = String( m0.name || '' ).slice( 0, 60 ); me.likes = Array.isArray( m0.likes ) ? m0.likes.slice( 0, 8 ) : []; me.colour = String( m0.colour || 'moss' ); me.photo = /^data:image\/jpeg;base64,/.test( m0.photo || '' ) ? m0.photo : ''; } } catch ( e ) {}
		gs.querySelectorAll( '[data-gs-if-me]' ).forEach( function ( el ) { el.hidden = ! me.name; } );
		// What the ready screen says next: "new" (the app asks everything), "rest" (it has the answers above), "kept" (set up before).
		var paintNext = function ( end ) { gs.querySelectorAll( '[data-gs-ready-next]' ).forEach( function ( el ) { el.hidden = el.getAttribute( 'data-gs-ready-next' ) !== end; } ); };
		paintNext( mem.get( 'stubli-gs-end' ) || 'new' );

		var conn = gs.querySelector( '[data-gs-conn]' ), connFound = gs.querySelector( '[data-gs-conn-found]' ), connWait = gs.querySelector( '[data-gs-conn-wait]' );
		var cs = null; // { host, base, rest, auth }
		var connState = function ( st ) {
			connFound.hidden = ! st; conn.hidden = !! st;
			connFound.querySelectorAll( '[data-gs-conn-state]' ).forEach( function ( d ) { d.hidden = d.getAttribute( 'data-gs-conn-state' ) !== st; } );
			if ( cs ) { connFound.querySelector( '[data-gs-conn-host]' ).textContent = shownHost( cs ); }
		};
		// The REST address: /wp-json/ on most sites, ?rest_route=/ where pretty addresses are off.
		var restUrl = function ( root, path ) { return root.indexOf( '?' ) > -1 ? root + path.replace( '?', '&' ) : root + path; };
		var getJson = function ( url ) { return fetchIn( url, 12000 ); };
		var look = function ( typed ) {
			conn.hidden = true; connFound.hidden = true; if ( connWait ) { connWait.hidden = false; }
			return realSite( typed ).then( lookAt );
		};
		var lookAt = function ( s ) {
			cs = { host: s.host, base: s.base };
			var tries = [ s.base + '/wp-json/', s.base + '/?rest_route=/' ];
			var next = function ( i ) {
				if ( i >= tries.length ) { return Promise.reject( new Error( 'none' ) ); }
				return getJson( tries[ i ] ).then( function ( j ) { if ( ! j || ! j.namespaces ) { throw new Error( 'notwp' ); } return { j: j, root: tries[ i ] }; } ).catch( function () { return next( i + 1 ); } );
			};
			return next( 0 ).then( function ( r ) {
				cs.rest = r.root;
				cs.stubli = r.j.namespaces.indexOf( 'stubli/v1' ) > -1;
				var ap = r.j.authentication && r.j.authentication[ 'application-passwords' ];
				cs.auth = ap && ap.endpoints && ap.endpoints.authorization;
				mem.set( 'stubli-gs-site', s.base );
				connState( cs.auth && /^https?:\/\//.test( cs.auth ) ? 'approve' : 'manual' );
			}, function () { connState( atWpcom( s ) ? 'soon' : 'none' ); } ).then( function () { if ( connWait ) { connWait.hidden = true; } } );
		};
		var approveHref = function () {
			var back = location.origin + location.pathname;
			return cs.auth + ( cs.auth.indexOf( '?' ) > -1 ? '&' : '?' ) + 'app_name=' + encodeURIComponent( T.setupName || 'Stubli Setup' ) +
				'&app_id=5b0f2c7e-1d3a-4e8b-9f6a-2c4d8e1b7a35&success_url=' + encodeURIComponent( back + '?gs=connected' ) + '&reject_url=' + encodeURIComponent( back + '?gs=declined' );
		};
		if ( conn ) {
			conn.addEventListener( 'submit', function ( e ) {
				e.preventDefault();
				var err = conn.querySelector( '.st-error' ), s = siteOf( conn.addr.value );
				if ( ! s ) { err.textContent = T.badAddress || 'That doesn\'t look like a web address. Try something like yourname.com.'; err.hidden = false; conn.addr.focus(); return; }
				err.hidden = true; look( s );
			} );
			connFound.querySelector( '[data-gs-conn-change]' ).addEventListener( 'click', function () { cs = null; connState( null ); conn.addr.focus(); } );
			connFound.querySelector( '[data-gs-conn-again]' ).addEventListener( 'click', function () { look( siteOf( conn.addr.value ) || cs ); } );
			// The address goes into the approve link only when tapped, so a changed address is never sent to the old one.
			connFound.querySelectorAll( '[data-gs-approve]' ).forEach( function ( a ) { a.addEventListener( 'click', function ( e ) { if ( ! cs || ! cs.auth ) { return; } e.preventDefault();
				// Remember, for this tab only, which site we sent to its Approve screen: the way back is accepted only from it.
				try { sessionStorage.setItem( 'stubli-gs-pending', JSON.stringify( { base: cs.base, host: cs.host, at: Date.now() } ) ); } catch ( x ) {}
				leave();
				location.href = approveHref(); } ); } );
		}

		// Back from the Approve screen. WordPress adds site_url, user_login and password to our address: take them
		// into memory and wipe them from the address bar and history straight away.
		var key = null, back = null;
		try {
			var q = new URLSearchParams( location.search );
			back = q.get( 'gs' );
			// Only a way back that this tab started, from the same site, within half an hour, over https (or a
			// computer's own test address). Anything else, such as a link someone sent, is ignored.
			var pend = null;
			try { pend = JSON.parse( sessionStorage.getItem( 'stubli-gs-pending' ) || 'null' ); sessionStorage.removeItem( 'stubli-gs-pending' ); } catch ( x ) {}
			var from = siteOf( q.get( 'site_url' ) );
			var safe = function ( b ) { return /^https:\/\//.test( b ) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test( b ); };
			if ( 'connected' === back && q.get( 'password' ) && q.get( 'user_login' ) && from && pend && pend.base && pend.host === from.host &&
				Date.now() - ( pend.at || 0 ) < 30 * 60 * 1000 && safe( pend.base ) ) {
				// The site we looked at ourselves, not the address in the link.
				key = { user: q.get( 'user_login' ), pass: q.get( 'password' ), site: siteOf( pend.base ) };
			}
			if ( back ) { mem.set( 'stubli-gs-away', '' ); history.replaceState( null, '', location.pathname + ( key && key.site ? '#gs-doing' : '#gs-connect' ) ); }
		} catch ( e ) {}


		var run = function () {
			gs.setAttribute( 'data-gs-running', '' );
			var keptOld = false, base = key.site.base, auth = 'Basic ' + btoa( unescape( encodeURIComponent( key.user + ':' + key.pass ) ) );
			var root = base + '/wp-json/', tick = function ( t, st ) { var li = gs.querySelector( '[data-task="' + t + '"]' ); if ( li ) { li.className = st; } };
			var api = function ( method, path, body, form ) {
				var o = { method: method, credentials: 'omit', headers: { Authorization: auth } };
				if ( form ) { o.body = form; } else if ( body ) { o.headers[ 'Content-Type' ] = 'application/json'; o.body = JSON.stringify( body ); }
				return fetch( restUrl( root, path ), o ).then( function ( r ) {
					return r.json().catch( function () { return {}; } ).then( function ( j ) { if ( ! r.ok ) { var e = new Error( ( j && j.message ) || r.status ); e.status = r.status; e.code = j && j.code; throw e; } return j; } );
				} );
			};
			var fail = function ( msg ) {
				gs.removeAttribute( 'data-gs-running' );
				gs.querySelectorAll( '[data-task].is-now' ).forEach( function ( li ) { li.className = 'is-bad'; } );
				var f = gs.querySelector( '[data-gs-fail]' ); f.hidden = false; f.querySelector( '[data-gs-fail-text]' ).textContent = msg;
				// Whatever happened, take the key back if we can, and say so if we couldn't.
				dropKey().then( function ( gone ) {
					if ( ! gone ) { f.querySelector( '[data-gs-fail-text]' ).textContent = msg + ' ' + ( T.keyLeft || 'A key named Stubli Setup may still be on your site. You can delete it in WordPress under Users → Profile → Application Passwords.' ); }
				} );
			};
			var dropKey = function () {
				// True only when the site confirms the key is gone.
				return api( 'GET', 'wp/v2/users/me/application-passwords/introspect' ).then( function ( k ) {
					if ( ! k || ! k.uuid ) { return false; }
					return api( 'DELETE', 'wp/v2/users/me/application-passwords/' + k.uuid ).then( function ( d ) { return !! ( d && d.deleted ); } );
				} ).catch( function () { return false; } );
			};
			var findStubli = function () {
				return api( 'GET', 'wp/v2/plugins?search=stubli&context=edit' ).then( function ( list ) { return ( list || [] ).filter( function ( p ) { return /^stubli\//.test( p.plugin ); } )[ 0 ] || null; } );
			};
			var photoBlob = function () {
				var b = atob( me.photo.split( ',' )[ 1 ] ), a = new Uint8Array( b.length );
				for ( var i = 0; i < b.length; i++ ) { a[ i ] = b.charCodeAt( i ); }
				return new Blob( [ a ], { type: 'image/jpeg' } );
			};
			// A site without pretty addresses answers on ?rest_route=/.
			getJson( base + '/wp-json/' ).catch( function () { root = base + '/?rest_route=/'; } ).then( function () {
				tick( 'add', 'is-now' );
				return findStubli();
			} ).then( function ( p ) {
				if ( p ) { return p; }
				return api( 'POST', 'wp/v2/plugins', { slug: 'stubli', status: 'active' } ).catch( function ( e ) {
					// Installed but the answer went wrong? Look before giving up.
					return findStubli().then( function ( p2 ) { if ( p2 ) { return p2; } throw e; } );
				} );
			} ).catch( function ( e ) {
				// 401: the site didn't take the key at all (often a host or security plugin). 403: the key works, but
				// this account may not add plugins (not an administrator, or a WordPress.com plan without plugins).
				if ( 401 === e.status ) { throw new Error( T.keyRefused || 'Your site didn\'t accept Stubli Setup\'s key. Some hosts and security plugins block it. You can still add Stubli by hand.' ); }
				if ( 403 === e.status || 'rest_cannot_install_plugin' === e.code ) { throw new Error( T.cantInstall || 'Your site didn\'t let this account add plugins. You need to be the site\'s administrator, and on WordPress.com plugins need a paid plan. You can still add Stubli by hand.' ); }
				throw new Error( T.installFailed || 'Stubli couldn\'t be added to your site this time. You can add it by hand instead.' );
			} ).then( function ( p ) {
				tick( 'add', 'is-done' ); tick( 'on', 'is-now' );
				return 'active' === p.status ? p : api( 'POST', 'wp/v2/plugins/' + p.plugin, { status: 'active' } );
			} ).then( function () {
				tick( 'on', 'is-done' ); tick( 'me', 'is-now' );
				return api( 'GET', 'stubli/v1/setup' );
			} ).then( function ( st ) {
				if ( st && st.done ) { keptOld = true; return null; }
				if ( ! me.name ) { return null; }
				var c = { name: me.name, interests: me.likes, step: 3 };
				if ( st && st.accents && st.accents.some( function ( a ) { return a.key === me.colour; } ) ) { c.accent = me.colour; }
				return api( 'POST', 'stubli/v1/setup', c ).then( function () {
					if ( ! me.photo ) { return null; }
					var fd = new FormData(); fd.append( 'photo', photoBlob(), 'photo.jpg' );
					return api( 'POST', 'stubli/v1/setup/photo', null, fd ).catch( function () {} );
				} );
			} ).then( function () {
				tick( 'me', 'is-done' ); tick( 'key', 'is-now' );
				return dropKey();
			} ).then( function ( gone ) {
				tick( 'key', gone ? 'is-done' : 'is-bad' );
				gs.querySelector( '[data-gs-key-left]' ).hidden = !! gone;
				var kept = keptOld, end = kept ? 'kept' : ( me.name ? 'rest' : 'new' );
				key = null;
				mem.set( 'stubli-gs-end', end ); paintNext( end );
				// The answers did their job: nothing of them stays on this device but the address.
				try { localStorage.removeItem( 'stubli-gs-me' ); } catch ( e ) {}
				mem.set( 'stubli-gs-site', base ); mem.set( 'stubli-gs-step', 'ready' );
				gs.querySelector( '[data-gs-ready-host]' ).textContent = shownHost( { base: base, host: base.replace( /^https?:\/\//, '' ) } );
				gs.querySelector( '[data-gs-ready-soon]' ).hidden = kept || ! atWpcom( siteOf( base ) );
				gs.querySelector( '[data-gs-ready-kept]' ).hidden = ! kept;
				gs.querySelector( '[data-gs-app]' ).href = base + '/app/' + ( invite && ! kept ? '?stubli_invite=' + encodeURIComponent( invite.url ) : '' ) + '#' + ( kept ? 'home' : 'setup' );
				gs.removeAttribute( 'data-gs-running' );
				location.hash = '#gs-ready';
			} ).catch( function ( e ) { fail( e.message ); } );
		};
		if ( key && key.site ) { run(); }
		else if ( 'declined' === back && conn ) { var sv = siteOf( mem.get( 'stubli-gs-site' ) ); if ( sv ) { cs = sv; conn.addr.value = shownHost( sv ); look( sv ).then( function () { if ( cs && cs.auth ) { connState( 'declined' ); } } ); } }
		else if ( conn ) { var sv2 = siteOf( mem.get( 'stubli-gs-site' ) ); if ( sv2 ) { conn.addr.value = shownHost( sv2 ); } }
		// Back from the Approve screen: show Making your Stubli (or Connect) now; the page first showed where it was.
		if ( back ) { show( false ); }
		// Ready, coming back later: the address is all we know.
		var rh = gs.querySelector( '[data-gs-ready-host]' );
		if ( rh && ! rh.textContent ) { var sv3 = siteOf( mem.get( 'stubli-gs-site' ) ); if ( sv3 ) { rh.textContent = shownHost( sv3 ); gs.querySelector( '[data-gs-ready-soon]' ).hidden = 'kept' === mem.get( 'stubli-gs-end' ) || ! atWpcom( sv3 ); gs.querySelector( '[data-gs-app]' ).href = sv3.base + '/app/'; } }
		if ( wp ) {
			var find = wp.querySelector( '[data-gs-find]' ), found = wp.querySelector( '[data-gs-found]' ), site = null, checking = false;
			var setState = function ( on ) {
				found.querySelector( '[data-gs-state="add"]' ).hidden = on;
				found.querySelector( '[data-gs-state="on"]' ).hidden = ! on;
			};
			// Is Stubli on that site yet? Its public REST index lists stubli/v1.
			var check = function () {
				if ( ! site || checking ) { return; }
				checking = true;
				realSite( site ).then( function ( s ) { return fetch( s.base + '/wp-json/', { credentials: 'omit' } ); } ).then( function ( r ) { return r.json(); } ).then( function ( j ) {
					setState( !! ( j && j.namespaces && j.namespaces.indexOf( 'stubli/v1' ) > -1 ) );
				} ).catch( function () {} ).then( function () { checking = false; } );
			};
			var paintSite = function () {
				find.hidden = !! site; found.hidden = ! site;
				if ( ! site ) { return; }
				found.querySelector( '[data-gs-host]' ).textContent = shownHost( site );
				// Their own address, not wordpress.com: that would open the WordPress or Jetpack app on a phone that has it.
				found.querySelector( '[data-gs-add]' ).href = site.base + '/wp-admin/plugin-install.php?tab=plugin-information&plugin=stubli';
				// Your answers ride along (name, likes, colour; not the photo), for the app to fill in.
				var qs = [];
				if ( invite ) { qs.push( 'stubli_invite=' + encodeURIComponent( invite.url ) ); }
				if ( me.name ) { qs.push( 'stubli_me=' + encodeURIComponent( JSON.stringify( { n: me.name, l: me.likes, c: me.colour } ) ) ); }
				var open = site.base + '/app/' + ( qs.length ? '?' + qs.join( '&' ) : '' ) + '#setup';
				found.querySelector( '[data-gs-open]' ).href = open;
				setState( false );
				check();
			};
			find.addEventListener( 'submit', function ( e ) {
				e.preventDefault();
				var err = find.querySelector( '.st-error' ), s = siteOf( find.addr.value );
				if ( ! s ) { err.textContent = T.badAddress || 'That doesn\'t look like a web address. Try something like yourname.com.'; err.hidden = false; find.addr.focus(); return; }
				err.hidden = true; site = s; mem.set( 'stubli-gs-site', s.base );
				gs.querySelectorAll( '[data-gs-site] input[name="addr"]' ).forEach( function ( i ) { i.value = s.host; } );
				paintSite();
			} );
			found.querySelector( '[data-gs-change]' ).addEventListener( 'click', function () { site = null; paintSite(); find.addr.focus(); } );
			// Back from WordPress.com (tab switch or the Back button): look again.
			document.addEventListener( 'visibilitychange', function () { if ( 'visible' === document.visibilityState ) { check(); } } );
			window.addEventListener( 'pageshow', check );
			if ( savedSite ) { site = savedSite; find.addr.value = savedSite.host; paintSite(); }
			// From Connect: the address typed there comes along, so it is never asked twice.
			window.addEventListener( 'hashchange', function () {
				if ( '#gs-install' !== location.hash || ! cs || ( site && site.base === cs.base ) ) { return; }
				find.addr.value = shownHost( cs );
				if ( cs.rest ) { site = { host: cs.host, base: cs.base }; paintSite(); }
			} );
		}
	}

	/* Carousel: "1 of N", dots, arrow keys. */
	document.querySelectorAll( '[data-st-carousel]' ).forEach( function ( c ) {
		var track = c.querySelector( '.st-carousel-track' );
		var slides = track.children;
		var count = c.querySelector( '.st-carousel-count' );
		var dots = c.querySelectorAll( '.st-dots span' );
		if ( slides.length < 2 ) { return; }
		var current = -1;
		function update() {
			var i = Math.round( track.scrollLeft / Math.max( 1, track.clientWidth ) );
			i = Math.max( 0, Math.min( slides.length - 1, i ) );
			if ( i === current ) { return; }
			current = i;
			if ( count ) { count.textContent = ( T.of || '%1$d of %2$d' ).replace( '%1$d', i + 1 ).replace( '%2$d', slides.length ); }
			dots.forEach( function ( d, n ) { d.classList.toggle( 'is-on', n === i ); } );
		}
		track.addEventListener( 'scroll', function () { window.requestAnimationFrame( update ); }, { passive: true } );
		track.addEventListener( 'keydown', function ( e ) {
			if ( e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' ) { return; }
			e.preventDefault();
			var next = Math.max( 0, Math.min( slides.length - 1, current + ( e.key === 'ArrowRight' ? 1 : -1 ) ) );
			track.scrollTo( { left: next * track.clientWidth, behavior: matchMedia( '(prefers-reduced-motion: reduce)' ).matches ? 'auto' : 'smooth' } );
		} );
		update();
	} );

	/* Full screen: tap or click a photo to see it as large as the screen allows, at
	   full size. Swipe or arrow keys for the next photo; close with ✕, Esc, Back or
	   a swipe down. Pinch to zoom is the browser's own. */
	var lb = null;
	function lbClose( fromHistory ) {
		if ( ! lb ) { return; }
		var o = lb; lb = null;
		document.removeEventListener( 'keydown', o.onKey, true );
		o.el.remove();
		document.documentElement.classList.remove( 'st-lb-open' );
		if ( ! fromHistory && history.state && history.state.stLb ) { history.back(); }
		if ( o.from && o.from.focus ) { o.from.focus( { preventScroll: true } ); }
	}
	window.addEventListener( 'popstate', function () { if ( lb ) { lbClose( true ); } } );
	function lbOpen( btn ) {
		var c = btn.closest( '[data-st-carousel]' );
		if ( c && c.classList.contains( 'has-note' ) && ! c.classList.contains( 'is-revealed' ) ) { return; }
		var all = Array.prototype.slice.call( ( c || document ).querySelectorAll( '[data-st-zoom]' ) );
		var start = Math.max( 0, all.indexOf( btn ) ), n = all.length;
		var el = document.createElement( 'div' );
		el.className = 'st-lb'; el.setAttribute( 'role', 'dialog' ); el.setAttribute( 'aria-modal', 'true' );
		var track = document.createElement( 'div' ); track.className = 'st-lb-track';
		all.forEach( function ( b, i ) {
			var f = document.createElement( 'figure' ), img = document.createElement( 'img' ), small = b.querySelector( 'img' );
			img.alt = b.getAttribute( 'data-alt' ) || '';
			img.decoding = 'async';
			// Show the picture already on the page at once, then swap in the full-size file.
			if ( small ) { img.src = small.currentSrc || small.src; }
			var full = new Image(); full.onload = function () { img.src = full.src; }; if ( Math.abs( i - start ) <= 1 ) { full.src = b.getAttribute( 'data-st-zoom' ); } else { img.setAttribute( 'data-full', b.getAttribute( 'data-st-zoom' ) ); img._full = full; }
			f.appendChild( img ); track.appendChild( f );
		} );
		var mk = function ( cls, label, svg ) { var b = document.createElement( 'button' ); b.type = 'button'; b.className = cls; b.setAttribute( 'aria-label', label ); b.innerHTML = svg; return b; };
		var ico = function ( d ) { return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; };
		var close = mk( 'st-lb-close', T.close || 'Close', ico( 'M6 6l12 12M18 6L6 18' ) );
		var count = document.createElement( 'p' ); count.className = 'st-lb-count'; count.setAttribute( 'aria-live', 'polite' );
		el.appendChild( track ); el.appendChild( close );
		var prev = null, next = null;
		if ( n > 1 ) {
			prev = mk( 'st-lb-nav st-lb-prev', T.prevPhoto || 'Previous photo', ico( 'M15 5l-7 7 7 7' ) );
			next = mk( 'st-lb-nav st-lb-next', T.nextPhoto || 'Next photo', ico( 'M9 5l7 7-7 7' ) );
			el.appendChild( prev ); el.appendChild( next ); el.appendChild( count );
		}
		document.body.appendChild( el );
		document.documentElement.classList.add( 'st-lb-open' );
		var reduce = matchMedia( '(prefers-reduced-motion: reduce)' ).matches, cur = -1;
		var go = function ( i, smooth ) { i = Math.max( 0, Math.min( n - 1, i ) ); track.scrollTo( { left: i * track.clientWidth, behavior: smooth && ! reduce ? 'smooth' : 'auto' } ); };
		var update = function () {
			var i = Math.max( 0, Math.min( n - 1, Math.round( track.scrollLeft / Math.max( 1, track.clientWidth ) ) ) );
			if ( i === cur ) { return; }
			cur = i;
			el.setAttribute( 'aria-label', ( T.photoOf || 'Photo %1$d of %2$d' ).replace( '%1$d', i + 1 ).replace( '%2$d', n ) );
			if ( n > 1 ) { count.textContent = ( T.of || '%1$d of %2$d' ).replace( '%1$d', i + 1 ).replace( '%2$d', n ); prev.disabled = i === 0; next.disabled = i === n - 1; }
			// Load the full-size files next to this one.
			[ i - 1, i, i + 1 ].forEach( function ( k ) { var im = track.children[ k ] && track.children[ k ].firstChild; if ( im && im._full && ! im._full.src ) { im._full.src = im.getAttribute( 'data-full' ); } } );
		};
		track.addEventListener( 'scroll', function () { window.requestAnimationFrame( update ); }, { passive: true } );
		go( start, false ); update();
		close.addEventListener( 'click', function () { lbClose( false ); } );
		if ( prev ) { prev.addEventListener( 'click', function () { go( cur - 1, true ); } ); next.addEventListener( 'click', function () { go( cur + 1, true ); } ); }
		// A tap on the dark space around the photo closes, like most viewers.
		el.addEventListener( 'click', function ( e ) { if ( e.target === el || e.target.tagName === 'FIGURE' ) { lbClose( false ); } } );
		// Swipe down to close.
		var y0 = null, x0 = 0;
		track.addEventListener( 'touchstart', function ( e ) { if ( e.touches.length === 1 && ( ! window.visualViewport || window.visualViewport.scale <= 1.01 ) ) { y0 = e.touches[ 0 ].clientY; x0 = e.touches[ 0 ].clientX; } else { y0 = null; } }, { passive: true } );
		track.addEventListener( 'touchend', function ( e ) { if ( y0 === null ) { return; } var t = e.changedTouches[ 0 ], dy = t.clientY - y0, dx = Math.abs( t.clientX - x0 ); y0 = null; if ( dy > 90 && dx < dy / 2 ) { lbClose( false ); } }, { passive: true } );
		var onKey = function ( e ) {
			if ( e.key === 'Escape' ) { e.preventDefault(); lbClose( false ); return; }
			if ( e.key === 'ArrowRight' || e.key === 'ArrowLeft' ) { e.preventDefault(); go( cur + ( e.key === 'ArrowRight' ? 1 : -1 ), true ); return; }
			if ( e.key === 'Tab' ) {
				// Keep the keyboard inside the viewer.
				var f = Array.prototype.filter.call( el.querySelectorAll( 'button' ), function ( b ) { return ! b.disabled; } );
				var a = f.indexOf( document.activeElement );
				e.preventDefault();
				f[ ( a + ( e.shiftKey ? -1 : 1 ) + f.length ) % f.length ].focus();
			}
		};
		document.addEventListener( 'keydown', onKey, true );
		lb = { el: el, from: btn, onKey: onKey };
		try { history.pushState( { stLb: 1 }, '' ); } catch ( x ) {}
		close.focus( { preventScroll: true } );
		var onResize = function () { if ( lb && lb.el === el ) { go( cur, false ); } else { window.removeEventListener( 'resize', onResize ); } };
		window.addEventListener( 'resize', onResize );
	}
	document.addEventListener( 'click', function ( e ) {
		var b = e.target.closest( '[data-st-zoom]' );
		if ( ! b ) { return; }
		e.preventDefault();
		lbOpen( b );
	} );

	/* Content note: blurred until the visitor chooses to look. */
	document.addEventListener( 'click', function ( e ) {
		var b = e.target.closest( '[data-st-reveal]' );
		if ( ! b ) { return; }
		var c = b.closest( '[data-st-carousel]' );
		c.classList.add( 'is-revealed' );
		var track = c.querySelector( '.st-carousel-track' );
		if ( track ) { track.focus(); }
	} );

	/* Video: nothing loads from the video site until play is pressed. */
	document.addEventListener( 'click', function ( e ) {
		var b = e.target.closest( '.st-video-play' );
		if ( ! b ) { return; }
		var box = b.closest( '[data-st-video]' );
		var f = document.createElement( 'iframe' );
		f.src = box.getAttribute( 'data-st-video' );
		f.allow = 'autoplay; fullscreen; picture-in-picture';
		f.allowFullscreen = true;
		f.title = b.getAttribute( 'aria-label' ) || 'Video';
		box.replaceChildren( f );
	} );

	/* "Following" (0.2.136, Celestine 20 Nov: "I followed Tanya but her page doesn't say I'm following").
	   A Stubli doesn't know who follows it (no follower lists), so this is worked out on the visitor's device only:
	   - coming back from your own Stubli after following, the link carries ?stubli_following=1, kept on this device;
	   - if this device remembers your Stubli's address (from "Follow" here before), its public "Sites I follow" list
	     is read, and this site being on it counts too. Nothing is sent anywhere. */
	( function () {
		var box = document.querySelector( '[data-st-follow]' );
		var key = 'stubli-following';
		try {
			var q = new URLSearchParams( location.search );
			if ( q.get( 'stubli_following' ) === '1' ) {
				store.set( key, '1' );
				q.delete( 'stubli_following' );
				var rest = q.toString();
				history.replaceState( null, '', location.pathname + ( rest ? '?' + rest : '' ) + location.hash );
			}
		} catch ( e ) {}
		if ( ! box ) { return; }
		var mark = function () {
			var pill = box.querySelector( '.st-pill' );
			if ( ! pill || box.classList.contains( 'is-following' ) ) { return; }
			box.classList.add( 'is-following' );
			pill.classList.remove( 'st-pill-primary' );
			pill.classList.add( 'st-pill-quiet' );
			var label = pill.querySelector( 'span' );
			if ( label ) { label.textContent = '✓ ' + box.getAttribute( 'data-following' ); }
		};
		if ( store.get( key ) === '1' ) { mark(); return; }
		var home = store.get( 'stubli-home' );
		if ( ! home || ! window.fetch ) { return; }
		var norm = function ( u ) { return String( u || '' ).replace( /^https?:\/\//i, '' ).replace( /^www\./i, '' ).replace( /\/+$/, '' ).toLowerCase(); };
		var here = norm( box.getAttribute( 'data-site' ) );
		if ( norm( home ) === here ) { return; }
		var ctl = window.AbortController ? new AbortController() : null;
		if ( ctl ) { setTimeout( function () { ctl.abort(); }, 6000 ); }
		fetch( ( /^(localhost|127\.)/.test( home ) ? 'http://' : 'https://' ) + home.replace( /^https?:\/\//i, '' ) + '/wp-json/stubli/v1/following', { credentials: 'omit', signal: ctl ? ctl.signal : undefined } )
			.then( function ( r ) { return r.ok ? r.json() : []; } )
			.then( function ( list ) {
				if ( Array.isArray( list ) && list.some( function ( f ) { return f && norm( f.url ) === here; } ) ) { store.set( key, '1' ); mark(); }
			} ).catch( function () {} );
	} )();

	/* Straight to your own Stubli (0.2.138, Celestine 20 Nov): once this device knows your Stubli, the envelope,
	   Follow and the other "from your own Stubli" links open your app directly, without the address form.
	   Coming back with the Back button (your Stubli didn't open?) brings the form back for this visit. */
	( function () {
		var ss = { get: function ( k ) { try { return sessionStorage.getItem( k ); } catch ( e ) { return null; } }, set: function ( k, v ) { try { sessionStorage.setItem( k, v ); } catch ( e ) {} } };
		var nav = ( window.performance && performance.getEntriesByType && performance.getEntriesByType( 'navigation' )[ 0 ] ) || {};
		var cameBack = function () { if ( ss.get( 'stubli-direct' ) === '1' ) { ss.set( 'stubli-direct', 'off' ); } };
		if ( nav.type === 'back_forward' ) { cameBack(); } else if ( ss.get( 'stubli-direct' ) === '1' ) { ss.set( 'stubli-direct', '' ); }
		window.addEventListener( 'pageshow', function ( e ) { if ( e.persisted ) { cameBack(); } } );
		var homeUrl = function () {
			var saved = store.get( 'stubli-home' );
			if ( ! saved || ss.get( 'stubli-direct' ) === 'off' ) { return ''; }
			var home = ( /^(localhost|127\.)/.test( saved ) ? 'http://' : 'https://' ) + saved.replace( /\/+$/, '' );
			try { if ( new URL( home ).host === location.host ) { return ''; } } catch ( e ) { return ''; }
			return home;
		};
		document.addEventListener( 'click', function ( e ) {
			if ( e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey ) { return; }
			var a = e.target.closest ? e.target.closest( 'a[data-st-letter], a[href*="/from-your-stubli/"]' ) : null;
			if ( ! a ) { return; }
			var home = homeUrl(); if ( ! home ) { return; }
			var act = '', target = '', p = '';
			if ( a.hasAttribute( 'data-st-letter' ) ) { act = 'note'; target = a.getAttribute( 'data-st-letter' ); }
			else {
				var u; try { u = new URL( a.href ); } catch ( x ) { return; }
				act = u.searchParams.get( 'do' ) || ''; target = u.searchParams.get( 'url' ) || ''; p = u.searchParams.get( 'p' ) || '';
				try { if ( /%[0-9a-f]{2}/i.test( target ) ) { target = decodeURIComponent( target ); } } catch ( x ) {}
			}
			if ( ! /^(follow|note|comment|sign)$/.test( act ) || ! /^https?:\/\//.test( target ) ) { return; }
			e.preventDefault();
			ss.set( 'stubli-direct', '1' );
			var dest = home + '/app/?act=1&do=' + act + '&url=' + encodeURIComponent( target );
			if ( p !== '' && p !== '-1' ) { dest += '&p=' + encodeURIComponent( p ); }
			window.location.href = dest;
		} );
	} )();

	/* From your own Stubli: remember the address and go to that site. */
	document.querySelectorAll( '[data-st-remote]' ).forEach( function ( form ) {
		var input = form.querySelector( 'input' );
		var err = form.querySelector( '.st-error' );
		var saved = store.get( 'stubli-home' );
		if ( saved && ! input.value ) { input.value = saved; }
		input.addEventListener( 'input', function () { err.hidden = true; input.removeAttribute( 'aria-invalid' ); } );
		input.setAttribute( 'type', 'text' );
		form.addEventListener( 'submit', function ( e ) {
			e.preventDefault();
			var raw = input.value.trim();
			if ( ! /^https?:\/\//i.test( raw ) ) { raw = 'https://' + raw; }
			var url;
			try { url = new URL( raw ); } catch ( x ) { url = null; }
			if ( ! url || url.hostname.indexOf( '.' ) < 1 && url.hostname !== 'localhost' && ! /^\d+\.\d+\.\d+\.\d+$/.test( url.hostname ) ) {
				err.textContent = T.badAddress || 'That doesn\'t look like a website address.';
				err.hidden = false;
				input.setAttribute( 'aria-invalid', 'true' );
				input.focus();
				return;
			}
			var home = url.origin + url.pathname.replace( /\/+$/, '' );
			store.set( 'stubli-home', url.host + url.pathname.replace( /\/+$/, '' ) );
			var dest = home + '/app/?act=1&do=' + encodeURIComponent( form.getAttribute( 'data-do' ) ) + '&url=' + encodeURIComponent( form.getAttribute( 'data-target' ) );
			if ( form.getAttribute( 'data-invite' ) ) { dest += '&invite=' + encodeURIComponent( form.getAttribute( 'data-invite' ) ); }
			if ( form.getAttribute( 'data-p' ) && form.getAttribute( 'data-p' ) !== '-1' ) { dest += '&p=' + encodeURIComponent( form.getAttribute( 'data-p' ) ); }
			window.location.href = dest;
		} );
	} );
	/* Feedback form on stubli.app. */
	document.querySelectorAll( '[data-st-feedback]' ).forEach( function ( form ) {
		var q = form.querySelector( '[data-st-q]' ), ta = form.querySelector( 'textarea' ), err = form.querySelector( '.st-error' ), btn = form.querySelector( 'button[type="submit"]' );
		form.querySelectorAll( 'input[name="kind"]' ).forEach( function ( r ) {
			r.addEventListener( 'change', function () { q.textContent = r.getAttribute( 'data-q' ); ta.placeholder = r.getAttribute( 'data-ph' ); } );
		} );
		var ua = navigator.userAgent;
		var device = ( /iPhone/.test( ua ) ? 'iPhone' : /iPad/.test( ua ) ? 'iPad' : /Android/.test( ua ) ? 'Android' : /Mac OS X/.test( ua ) ? 'Mac' : /Windows/.test( ua ) ? 'Windows' : /Linux/.test( ua ) ? 'Linux' : 'Other' ) + ' · ' +
			( /Edg\//.test( ua ) ? 'Edge' : /Firefox\//.test( ua ) ? 'Firefox' : /CriOS|Chrome\//.test( ua ) ? 'Chrome' : /Safari\//.test( ua ) ? 'Safari' : 'Browser' );
		form.addEventListener( 'submit', function ( e ) {
			e.preventDefault();
			err.hidden = true;
			if ( ! ta.value.trim() ) { err.textContent = 'Write a few words first.'; err.hidden = false; ta.focus(); return; }
			var fd = new FormData( form );
			fd.set( 'device', device ); fd.set( 'version', form.getAttribute( 'data-version' ) || '' ); fd.set( 'source', 'web' );
			var shot = form.querySelector( 'input[type="file"]' );
			if ( shot && ( ! shot.files.length || shot.files[ 0 ].size > 8 * 1024 * 1024 ) ) { fd.delete( 'screenshot' ); }
			btn.disabled = true; btn.textContent = 'Sending…';
			fetch( form.getAttribute( 'data-url' ), { method: 'POST', body: fd, credentials: 'omit' } ).then( function ( r ) {
				return r.json().then( function ( d ) { if ( ! r.ok ) { throw new Error( ( d && d.message ) || 'The note didn\'t go through.' ); } } );
			} ).then( function () {
				form.hidden = true;
				btn.disabled = false; btn.textContent = 'Send feedback';
				var done = document.querySelector( '[data-st-feedback-done]' ); done.hidden = false; done.focus();
			} ).catch( function ( x ) {
				err.textContent = ( x && x.message ) || 'The note didn\'t go through. Try again in a moment.'; err.hidden = false;
				btn.disabled = false; btn.textContent = 'Send feedback';
			} );
		} );
	} );
}() );

/* Prompt cards behind the profile card: arrows, dots and swipe. */
( function () {
	document.querySelectorAll( '[data-st-stack]' ).forEach( function ( stack ) {
		var cards = Array.prototype.slice.call( stack.querySelectorAll( '[data-st-card]' ) );
		var nav = stack.parentNode.querySelector( '[data-st-stack-nav]' );
		if ( cards.length < 2 || ! nav ) { return; }
		var dots = nav.querySelectorAll( '.st-stack-dots span' ), status = nav.querySelector( '[data-st-stack-status]' ), i = 0;
		stack.classList.add( 'is-live' ); nav.hidden = false;
		function show( n, announce ) {
			i = ( n + cards.length ) % cards.length;
			cards.forEach( function ( c, k ) {
				var pos = ( k - i + cards.length ) % cards.length;
				c.setAttribute( 'data-pos', pos > 2 ? 'hide' : String( pos ) );
				if ( pos === 0 ) { c.removeAttribute( 'aria-hidden' ); c.inert = false; } else { c.setAttribute( 'aria-hidden', 'true' ); c.inert = true; }
			} );
			Array.prototype.forEach.call( dots, function ( d, k ) { d.classList.toggle( 'is-on', k === i ); } );
			if ( announce && status ) { status.textContent = ( i + 1 ) + ' / ' + cards.length + ': ' + ( cards[ i ].getAttribute( 'aria-label' ) || '' ); }
		}
		nav.querySelector( '[data-st-prev]' ).addEventListener( 'click', function () { show( i - 1, true ); } );
		nav.querySelector( '[data-st-next]' ).addEventListener( 'click', function () { show( i + 1, true ); } );
		var x0 = null, y0 = null;
		stack.addEventListener( 'touchstart', function ( e ) { x0 = e.touches[ 0 ].clientX; y0 = e.touches[ 0 ].clientY; }, { passive: true } );
		stack.addEventListener( 'touchend', function ( e ) {
			if ( x0 === null ) { return; }
			var dx = e.changedTouches[ 0 ].clientX - x0, dy = e.changedTouches[ 0 ].clientY - y0; x0 = null;
			if ( Math.abs( dx ) > 40 && Math.abs( dx ) > Math.abs( dy ) ) { show( dx < 0 ? i + 1 : i - 1, true ); }
		} );
		show( 0, false );
	} );
}() );


/* Reply to a prompt card: tabs, and the guest note form. */
( function () {
	var tabs = document.querySelector( '[data-st-note-tabs]' );
	if ( tabs ) {
		var btns = Array.prototype.slice.call( tabs.querySelectorAll( '[role=tab]' ) );
		var pick = function ( b, focus ) {
			btns.forEach( function ( x ) {
				var on = x === b;
				x.setAttribute( 'aria-selected', on ? 'true' : 'false' );
				x.tabIndex = on ? 0 : -1;
				document.getElementById( x.getAttribute( 'aria-controls' ) ).hidden = ! on;
			} );
			if ( focus ) { b.focus(); }
		};
		btns.forEach( function ( b, k ) {
			b.addEventListener( 'click', function () { pick( b ); } );
			b.addEventListener( 'keydown', function ( e ) {
				if ( e.key === 'ArrowRight' || e.key === 'ArrowLeft' ) { e.preventDefault(); pick( btns[ ( k + ( e.key === 'ArrowRight' ? 1 : -1 ) + btns.length ) % btns.length ], true ); }
			} );
		} );
		pick( btns[ 0 ] );
	}
	var form = document.querySelector( '[data-st-note]' );
	if ( ! form ) { return; }
	var err = form.querySelector( '.st-error' ), btn = form.querySelector( 'button[type=submit]' );
	form.addEventListener( 'submit', function ( e ) {
		e.preventDefault();
		var get = function ( n ) { return ( form.elements[ n ] && form.elements[ n ].value || '' ).trim(); };
		var missing = ! get( 'text' ) ? 'text' : ! get( 'name' ) ? 'name' : '';
		if ( missing ) {
			err.textContent = form.getAttribute( 'data-need-' + missing ) || 'Write a few words first.';
			err.hidden = false; form.elements[ missing ].focus(); return;
		}
		err.hidden = true; btn.disabled = true; btn.textContent = 'Sending…';
		fetch( form.getAttribute( 'data-url' ), {
			method: 'POST', headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify( { text: get( 'text' ), name: get( 'name' ), contact: get( 'contact' ), website: get( 'website' ), prompt: form.getAttribute( 'data-prompt' ) } )
		} ).then( function ( r ) { return r.json().then( function ( d ) { return { ok: r.ok, d: d }; } ); } ).then( function ( res ) {
			if ( ! res.ok ) { throw new Error( ( res.d && res.d.message ) || '' ); }
			form.hidden = true;
			var done = document.querySelector( '[data-st-note-done]' ); done.hidden = false; done.focus();
			if ( tabs ) { tabs.hidden = true; }
		} ).catch( function ( x ) {
			btn.disabled = false; btn.textContent = 'Send note';
			err.textContent = x.message || 'The note didn\'t go through. Check your connection and try again.'; err.hidden = false;
		} );
	} );
}() );


/* Guest book: the owner pins or unpins an entry right on the page. */
( function () {
	var list = document.querySelector( '[data-st-gb]' );
	if ( ! list ) { return; }
	list.addEventListener( 'click', function ( e ) {
		var b = e.target.closest( '[data-st-gb-pin]' );
		if ( ! b || b.disabled ) { return; }
		var on = b.getAttribute( 'data-pinned' ) !== '1';
		b.disabled = true;
		fetch( list.getAttribute( 'data-api' ) + b.getAttribute( 'data-st-gb-pin' ) + '/pin', { method: on ? 'POST' : 'DELETE', credentials: 'same-origin', headers: { 'X-WP-Nonce': list.getAttribute( 'data-nonce' ) } } )
			.then( function ( r ) { if ( ! r.ok ) { throw new Error( 'no' ); } location.reload(); } )
			.catch( function () { b.disabled = false; } );
	} );
}() );



/* Latest, on wider screens: as many of the newest posts as fill the card
   beside the profile, whole rows only. */
( function () {
	var box = document.querySelector( '[data-st-latest]' );
	if ( ! box ) { return; }
	var fit = function () {
		var rows = box.querySelectorAll( '.st-latest-row' );
		Array.prototype.forEach.call( rows, function ( r ) { r.classList.remove( 'is-cut' ); } );
		if ( getComputedStyle( box ).position !== 'absolute' ) { return; }
		var h = box.clientHeight;
		Array.prototype.forEach.call( rows, function ( r ) { if ( r.offsetTop + r.offsetHeight > h + 1 ) { r.classList.add( 'is-cut' ); } } );
	};
	fit();
	window.addEventListener( 'resize', fit );
	window.addEventListener( 'load', fit );
	if ( window.ResizeObserver ) { new ResizeObserver( fit ).observe( box ); }
}() );


/* "and 4 more this week" under Latest opens the This week panel (2 Nov 2026).
   Closes with the ✕, a tap outside it, Escape, or the phone's Back button. */
( function () {
	var open = document.querySelector( '[data-st-week-open]' ), box = document.getElementById( 'st-week' );
	if ( ! open || ! box || typeof box.showModal !== 'function' ) { return; }
	var pushed = false;
	open.addEventListener( 'click', function ( e ) {
		e.preventDefault();
		box.showModal();
		try { history.pushState( { stWeek: 1 }, '' ); pushed = true; } catch ( err ) { pushed = false; }
	} );
	var shut = function () { if ( box.open ) { box.close(); } };
	box.querySelector( '[data-st-week-close]' ).addEventListener( 'click', shut );
	box.addEventListener( 'click', function ( e ) { if ( e.target === box ) { shut(); } } );
	box.addEventListener( 'close', function () {
		open.focus();
		if ( pushed ) { pushed = false; history.back(); }
	} );
	window.addEventListener( 'popstate', function () { if ( box.open ) { pushed = false; box.close(); } } );
	// Coming back from a post with the browser's Back button: start closed.
	window.addEventListener( 'pageshow', function ( e ) { if ( e.persisted && box.open ) { pushed = false; box.close(); } } );
}() );

/* stubli.app's home page: while a "Make your Stubli" card is on screen,
 * the same button in the top bar steps aside, so it's never shown twice. */
( function () {
	var join = document.querySelector( '.st-top-join' );
	var cards = document.querySelectorAll( '.st-welcome-card' );
	if ( ! join || ! cards.length || ! ( 'IntersectionObserver' in window ) ) {
		return;
	}
	var seen = new Set();
	var io = new IntersectionObserver( function ( entries ) {
		entries.forEach( function ( e ) { if ( e.isIntersecting ) { seen.add( e.target ); } else { seen.delete( e.target ); } } );
		join.classList.toggle( 'is-quiet', seen.size > 0 );
	} );
	Array.prototype.forEach.call( cards, function ( c ) { io.observe( c ); } );
}() );


/* The guest book's one form (0.2.130): sign in public, or tick Private to send a note only the owner sees.
   Messages come from the page, so they're translated. */
( function () {
	var form = document.querySelector( '[data-st-gb-write]' );
	if ( ! form ) { return; }
	var err = form.querySelector( '.st-error' ), btn = form.querySelector( 'button[type=submit]' ), box = form.querySelector( '[data-st-gb-private]' );
	var wrap = form.parentNode, text = form.elements.text;
	var isPrivate = function () { return box ? box.checked : form.hasAttribute( 'data-private' ); };
	var show = function () {
		var p = isPrivate();
		form.querySelector( '[data-st-gb-public]' ).hidden = p;
		form.querySelector( '[data-st-gb-privnote]' ).hidden = ! p;
		var a = wrap.querySelector( '[data-st-gb-own-public]' ), b = wrap.querySelector( '[data-st-gb-own-private]' );
		if ( a ) { a.hidden = p; } if ( b ) { b.hidden = ! p; }
		text.maxLength = p ? 1000 : 500;
		btn.textContent = btn.getAttribute( p ? 'data-label-private' : 'data-label-public' );
	};
	if ( box ) { box.addEventListener( 'change', function () { err.hidden = true; show(); } ); }
	// The envelope next to Follow lands here with Private ticked: open and start typing.
	if ( wrap.open && location.hash === '#write' ) { var go = function () { wrap.scrollIntoView( { block: 'start' } ); text.focus( { preventScroll: true } ); }; if ( document.readyState === 'complete' ) { go(); } else { window.addEventListener( 'load', go ); } }
	form.addEventListener( 'submit', function ( e ) {
		e.preventDefault();
		var get = function ( n ) { return ( form.elements[ n ] && form.elements[ n ].value || '' ).trim(); };
		var missing = ! get( 'text' ) ? 'text' : ! get( 'name' ) ? 'name' : '';
		if ( missing ) {
			err.textContent = form.getAttribute( 'data-need-' + missing ); err.hidden = false; form.elements[ missing ].focus(); return;
		}
		var p = isPrivate();
		err.hidden = true; btn.disabled = true; btn.textContent = form.getAttribute( 'data-sending' );
		var body = p ? { text: get( 'text' ), name: get( 'name' ), contact: get( 'contact' ), website: get( 'website' ), prompt: -1 }
			: { text: get( 'text' ), name: get( 'name' ), from: get( 'from' ), website: get( 'website' ) };
		fetch( form.getAttribute( p ? 'data-note-url' : 'data-sign-url' ), {
			method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( body )
		} ).then( function ( r ) { return r.json().then( function ( d ) { return { ok: r.ok, d: d }; } ); } ).then( function ( res ) {
			if ( ! res.ok ) { throw new Error( ( res.d && res.d.message ) || '' ); }
			form.hidden = true;
			Array.prototype.forEach.call( wrap.querySelectorAll( '.st-gb-own' ), function ( x ) { x.hidden = true; } );
			var done = wrap.querySelector( p ? '[data-st-gb-sent]' : '[data-st-gb-done]' ); done.hidden = false; done.focus();
		} ).catch( function ( x ) {
			btn.disabled = false; show();
			err.textContent = x.message || form.getAttribute( 'data-failed' ); err.hidden = false;
		} );
	} );
}() );
