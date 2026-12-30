/*
 * Stubli app: feed, composer, journal, Discover, What's new, setup wizard. No dependencies.
 * Hand-written and shipped as it is: no build step, nothing compiled or minified.
 * Source and history: https://github.com/celestinetan/stubli-plugin (assets/app/app.js)
 */
( function () {
	'use strict';
	var B = window.STUBLI || {};
	// Where Support Stubli goes: Celestine's Buy Me a Coffee page (0.72.0).
	var SUPPORT_URL = 'https://buymeacoffee.com/celestinetan';
	// Translations: the app's words come in English; B.i18n (sent by the
	// plugin for the site's language) swaps them. _f fills in %s in order.
	// Translations come through WordPress (wp.i18n), in the site's language.
	// _f fills in each %s in order, after translating.
	function __( s, d ) { return window.wp && wp.i18n ? wp.i18n.__( s, d || 'stubli' ) : s; }
	function _x( s, c, d ) { return window.wp && wp.i18n ? wp.i18n._x( s, c, d || 'stubli' ) : s; }
	// Fills %s in order, and numbered %1$s, %2$s (translators may reorder those).
	function _f( s ) { var a = arguments, i = 1; return s.replace( /%(?:(\d+)\$)?s/g, function ( m, n ) { return String( n ? a[ +n ] : a[ i++ ] ); } ); }
	var root = document.getElementById( 'app' );
	var store = {
		get: function ( k ) { try { return localStorage.getItem( k ); } catch ( e ) { return null; } },
		set: function ( k, v ) { try { localStorage.setItem( k, v ); } catch ( e ) {} },
		del: function ( k ) { try { localStorage.removeItem( k ); } catch ( e ) {} }
	};
	// A friend's invite, brought along from stubli.app's Make your Stubli: the setup uses it at "Your people".
	try {
		var qInv = new URLSearchParams( location.search ).get( 'stubli_invite' );
		if ( qInv && /^https?:\/\/[^\s]+$/i.test( qInv ) ) { store.set( 'stubli-pending-invite', qInv ); }
		// The answers given on stubli.app before Stubli was added by hand (0.61.0): name, likes and colour.
		var qMe = new URLSearchParams( location.search ).get( 'stubli_me' );
		if ( qMe && qMe.length < 2000 ) { store.set( 'stubli-pending-me', qMe ); }
		if ( qInv || qMe ) { history.replaceState( null, '', location.pathname + location.hash ); }
	} catch ( e ) {}

	/* ── Helpers ── */
	// Titles and names can arrive with HTML entities ("Here&#8217;s").
	function unent( s ) { var t = document.createElement( 'textarea' ); t.innerHTML = String( s == null ? '' : s ); return t.value; }
	function initials( n ) { return unent( n ).trim().split( /\s+/ ).slice( 0, 2 ).map( function ( w ) { return w.charAt( 0 ); } ).join( '' ).toUpperCase(); }
	// A photo of a person; their initials if it's missing or fails to load.
	function face( url, name, size ) {
		var ini = '<span class="a-av a-ini" style="width:' + size + 'px;height:' + size + 'px" aria-hidden="true">' + esc( initials( name ) ) + '</span>';
		return url ? '<img src="' + esc( url ) + '" alt="" width="' + size + '" height="' + size + '" data-face="' + esc( initials( name ) ) + '">' : ini;
	}
	document.addEventListener( 'error', function ( e ) {
		var im = e.target;
		if ( im && im.tagName === 'IMG' && im.hasAttribute( 'data-face' ) ) {
			var sp = document.createElement( 'span' );
			sp.className = 'a-av a-ini'; sp.setAttribute( 'aria-hidden', 'true' );
			sp.style.width = im.width + 'px'; sp.style.height = im.height + 'px';
			sp.textContent = im.getAttribute( 'data-face' );
			im.replaceWith( sp );
		}
	}, true );
	// A small ? that opens the matching answer on stubli.app/help.
	function helpLink( path, what ) { return '<a class="a-helplink" href="https://stubli.app/help/' + path + '/" target="_blank" rel="noopener" aria-label="' + esc( _f( __( 'Help: %s', 'stubli' ), what ) ) + '" title="' + esc( __( 'How this works', 'stubli' ) ) + '">?</a>'; }
	function esc( s ) {
		return String( s == null ? '' : s ).replace( /[&<>"']/g, function ( c ) {
			return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ c ];
		} );
	}
	function $( sel, el ) { return ( el || root ).querySelector( sel ); }
	function $$( sel, el ) { return Array.prototype.slice.call( ( el || root ).querySelectorAll( sel ) ); }
	var I = {
		home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
		discover: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
		plus: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M12 8v8M8 12h8"/>',
		news: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
		you: '<circle cx="12" cy="9" r="3.6"/><path d="M5 20c1-3.6 3.9-5.5 7-5.5s6 1.9 7 5.5"/>',
		back: '<path d="M15 5l-7 7 7 7"/>',
		x: '<path d="M6 6l12 12M18 6 6 18"/>',
		link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
		video: '<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M10.5 9.5v5l4-2.5z"/>',
		rotate: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4v4h-4"/>',
		zoom: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4M8 11h6M11 8v6"/>',
		photo: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 2.5-2 4.5 3.5"/>',
		lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
		check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
		portrait: '<rect x="7" y="4" width="10" height="16" rx="2"/>',
		tall: '<rect x="7.5" y="2.5" width="9" height="19" rx="2"/>',
		square: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
		landscape: '<rect x="3" y="7.5" width="18" height="9" rx="2"/>',
		play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
		chev: '<path d="M9 6l6 6-6 6"/>',
		up: '<path d="M6 15l6-6 6 6"/>',
		down: '<path d="M6 9l6 6 6-6"/>',
		pin: '<path d="M12 17v5"/><path d="M8 3h8l-1 6 3 4H6l3-4z"/>',
		stack: '<rect x="8" y="8" width="12" height="12" rx="2" fill="currentColor" stroke="none"/><path d="M5 16V6a2 2 0 0 1 2-2h10" stroke-width="2.2"/>',
		menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
		dots: '<circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
		mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M4 7l8 6 8-6"/>',
		trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
		page: '<path d="M6 3.5h8l4 4v13H6z"/><path d="M9 11h6M9 15h4"/>',
		book: '<path d="M12 6.5C10.3 5.2 7.9 4.5 4 4.5v14c3.9 0 6.3.7 8 2 1.7-1.3 4.1-2 8-2v-14c-3.9 0-6.3.7-8 2z"/><path d="M12 6.5v14"/>',
		pen: '<path d="M15.5 4.5l4 4L9 19l-5 1 1-5z"/><path d="M13 7l4 4"/>',
		mark: '<path d="M6.5 3.5h11v17L12 16.5l-5.5 4z"/>',
		shelf: '<path d="M5 4v16M9 4v16M13.5 5l4 15M3 20h18"/>',
		place: '<path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.3"/>',
		camera: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
		heart: '<path d="M12 20s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/>',
		add: '<path d="M12 5v14M5 12h14"/>',
		people: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.8-3.2 3-5 5.5-5s4.7 1.8 5.5 5"/><circle cx="16.5" cy="9.5" r="2.6"/><path d="M15.5 14.2c2.6-.3 4.6 1.3 5.2 4.3"/>',
		sort: '<path d="M8 4v16M4.5 7.5 8 4l3.5 3.5M16 20V4M12.5 16.5 16 20l3.5-3.5"/>',
		grip: '<path d="M5 9h14M5 15h14"/>',
		ul: '<path d="M9.5 7h10M9.5 12h10M9.5 17h10"/><circle cx="5" cy="7" r="1.1" fill="currentColor" stroke="none"/><circle cx="5" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="5" cy="17" r="1.1" fill="currentColor" stroke="none"/>',
		ol: '<path d="M10 7h10M10 12h10M10 17h10"/><path d="M4 5.5 5.3 5v4M4 9h2.6" stroke-width="1.4"/><path d="M4 14.3a1.3 1.3 0 0 1 2.5.4c0 .9-2.5 1.7-2.5 3.3h2.6" stroke-width="1.4"/>',
		checklist: '<circle cx="5.5" cy="7" r="2.2"/><path d="m3.9 16.9 1.2 1.2 2.2-2.4"/><circle cx="5.5" cy="17" r="2.2"/><path d="M10.5 7h9.5M10.5 17h9.5"/>',
		bubble: '<path d="M12 4.5c4.7 0 8.5 3 8.5 6.9s-3.8 6.9-8.5 6.9c-.9 0-1.8-.1-2.6-.3L5 20l.9-3.5C4.4 15.2 3.5 13.4 3.5 11.4c0-3.9 3.8-6.9 8.5-6.9z"/>',
		share: '<path d="M12 15V4M8 7.5 12 3.8l4 3.7M6 11.5v7.5h12v-7.5"/>',
		save: '<path d="M12 4v11M8 11.5l4 3.7 4-3.7M5 19.5h14"/>',
		move: '<path d="M4 8.5h15M15.5 5 19 8.5 15.5 12M20 15.5H5M8.5 12 5 15.5 8.5 19"/>',
		block: '<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>',
		pause: '<circle cx="12" cy="12" r="8.5"/><path d="M10 9v6M14 9v6"/>',
		drop: '<path d="M12 3.5s6.5 6.6 6.5 11a6.5 6.5 0 0 1-13 0c0-4.4 6.5-11 6.5-11z"/>',
		help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8"/><path d="M12 16.6v.1" stroke-width="2.4"/>',
		phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
		counts: '<path d="M5 19.5v-6M12 19.5v-15M19 19.5v-10"/>',
		gear: '<path d="M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9"/><circle cx="15" cy="7.5" r="2"/><circle cx="9" cy="16.5" r="2"/>',
		quote: '<path d="M5 17.5c2.5-1 3.5-3 3.5-5.5V7.5H4.5v4.5h4M14 17.5c2.5-1 3.5-3 3.5-5.5V7.5h-4v4.5h4"/>'
	};
	function icon( n, w ) {
		return '<svg viewBox="0 0 24 24" width="' + ( w || 22 ) + '" height="' + ( w || 22 ) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + I[ n ] + '</svg>';
	}
	// The top of the main screens: the wordmark, Following (it never needs a dot, so the corner suits it; Letters moved to
	// the bar in 0.55.0, Celestine 20 Nov; the icon got its word, and People became Following, in 0.83.0), and anything else.
	function topRow( extra, here ) {
		return '<div class="a-top a-top-row">' + wordmark() + '<span class="a-top-acts"><a class="a-text-btn a-top-people" href="#discover"' + ( 'people' === here ? ' aria-current="page"' : '' ) + '>' + icon( 'people', 22 ) + '<span>' + __( 'Following', 'stubli' ) + '</span></a>' + ( extra || '' ) + '</span></div>';
	}
	function wordmark() {
		var mark = B.logo && B.logo.html ?
			'<span class="a-wordmark stw stw-' + esc( B.logo.key ) + '" role="img" aria-label="' + esc( __( 'Stubli', 'stubli' ) ) + '" title="' + esc( B.logo.title ) + '">' + B.logo.html + '</span>' :
			'<span class="a-wordmark" role="img" aria-label="' + esc( __( 'Stubli', 'stubli' ) ) + '"><span aria-hidden="true">st</span><svg viewBox="0 0 60 80" aria-hidden="true"><path d="M10.5 35.5V52a19.5 19.5 0 0 0 39 0V35.5" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round"/><circle cx="19" cy="15" r="6.2" fill="currentColor"/><circle cx="41" cy="15" r="6.2" fill="currentColor"/></svg><span aria-hidden="true">bli</span></span>';
		return '<span class="a-brand">' + mark + '<span class="a-beta">' + __( 'Beta', 'stubli' ) + '</span></span>';
	}
	/* Time of day on the reader's own clock: morning, afternoon, evening, night. */
	function daypart() {
		var h = new Date().getHours();
		return h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 18 ? 'afternoon' : h >= 18 && h < 22 ? 'evening' : 'night';
	}
	/*
	 * A small line drawing beside the greeting: the Stubli smile on a sun or a
	 * sleepy moon, over a ridge of Alps (a nod to Zurich). The sun rises behind
	 * the mountains in the morning, turns slowly in the afternoon, glows as it
	 * sets in the evening; at night the stars twinkle. Motion only when the
	 * reader hasn't asked for less (CSS).
	 */
	var skyN = 0;
	function sky( size ) {
		// The time of day in Stubli's line style, the sun and moon with the Stubli
		// smile. Motion only when allowed (CSS).
		var d = daypart(), s = size || 44;
		var f = function ( n ) { return ( +n ).toFixed( 1 ); };
		var ray = function ( cx, cy, a, r1, r2 ) { var c = Math.cos( a * Math.PI / 180 ), n = Math.sin( a * Math.PI / 180 ); return '<line x1="' + f( cx + r1 * c ) + '" y1="' + f( cy + r1 * n ) + '" x2="' + f( cx + r2 * c ) + '" y2="' + f( cy + r2 * n ) + '"/>'; };
		var star = function ( x, y, r, i ) { return '<path class="a-sky-star a-sky-star' + i + '" d="M' + x + ' ' + ( y - r ) + 'Q' + x + ' ' + y + ' ' + ( x + r ) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + ( y + r ) + 'Q' + x + ' ' + y + ' ' + ( x - r ) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + ( y - r ) + 'z" fill="currentColor" stroke="none"/>'; };
		var face = function ( cx, cy, r, asleep ) {
			var ex = r * 0.38, ey = cy - r * 0.14, er = Math.max( 0.7, r * 0.14 ), m = r * 0.4;
			var eyes = asleep ?
				'<path d="M' + f( cx - ex - er ) + ' ' + f( ey ) + 'q' + f( er ) + ' ' + f( er * 1.2 ) + ' ' + f( er * 2 ) + ' 0M' + f( cx + ex - er ) + ' ' + f( ey ) + 'q' + f( er ) + ' ' + f( er * 1.2 ) + ' ' + f( er * 2 ) + ' 0" stroke-width="1.1"/>' :
				'<circle cx="' + f( cx - ex ) + '" cy="' + f( ey ) + '" r="' + f( er ) + '" fill="currentColor" stroke="none"/><circle cx="' + f( cx + ex ) + '" cy="' + f( ey ) + '" r="' + f( er ) + '" fill="currentColor" stroke="none"/>';
			return eyes + '<path d="M' + f( cx - m ) + ' ' + f( cy + r * 0.2 ) + 'a' + f( m ) + ' ' + f( m ) + ' 0 0 0 ' + f( 2 * m ) + ' 0" stroke-width="1.2"/>';
		};
		// Morning: the sun and a coffee. Afternoon: high sun and a cloud. Evening:
		// the sun hands the sky over to the moon. Night: the moon, smiling.
		// A crescent: outer circle (cx, cy, 12k) minus an inner one up and right.
		var moon = function ( cx, cy, k, sleepy ) {
			var r0 = 12 * k, r1 = 9 * k, ix = cx + 7 * k, iy = cy - 6 * k;
			var dx = ix - cx, dy = iy - cy, dd = Math.sqrt( dx * dx + dy * dy );
			var aa = ( r0 * r0 - r1 * r1 + dd * dd ) / ( 2 * dd ), hh = Math.sqrt( r0 * r0 - aa * aa );
			var mx = cx + aa * dx / dd, my = cy + aa * dy / dd;
			var p1 = [ mx + hh * dy / dd, my - hh * dx / dd ], p2 = [ mx - hh * dy / dd, my + hh * dx / dd ];
			// The face sits in the thick of the crescent, level with the inner curve's edge.
			var fy = iy + 1.5 * k, xin = ix - Math.sqrt( r1 * r1 - ( fy - iy ) * ( fy - iy ) ), xout = cx - Math.sqrt( r0 * r0 - ( fy - cy ) * ( fy - cy ) );
			var fx = ( xin + xout ) / 2, t = xin - xout;
			// p1 → p2 the long way round the outer circle, back along the inner one.
			var cross = ( p1[ 0 ] - cx ) * ( p2[ 1 ] - cy ) - ( p1[ 1 ] - cy ) * ( p2[ 0 ] - cx );
			var sw = cross > 0 ? 0 : 1;
			return '<g class="a-sky-moon"><path d="M' + f( p1[ 0 ] ) + ' ' + f( p1[ 1 ] ) + 'A' + f( r0 ) + ' ' + f( r0 ) + ' 0 1 ' + sw + ' ' + f( p2[ 0 ] ) + ' ' + f( p2[ 1 ] ) + 'A' + f( r1 ) + ' ' + f( r1 ) + ' 0 0 ' + ( 1 - sw ) + ' ' + f( p1[ 0 ] ) + ' ' + f( p1[ 1 ] ) + 'Z"/>' + face( fx, fy, t * 0.5, sleepy ) + '</g>';
		};
		var steam = function ( x, k ) { return '<path class="a-sky-steam a-sky-steam' + k + '" d="M' + x + ' 24c-1.6 -1.6 1.6 -3 0 -4.6s1.6 -3 0 -4.6" stroke-width="1.3"/>'; };
		var body;
		if ( d === 'morning' ) {
			body = '<g class="a-sky-rise"><g class="a-sky-rays">' + [ 0, 45, 90, 135, 180, 225, 270, 315 ].map( function ( a ) { return ray( 14, 13, a, 7.6, 10 ); } ).join( '' ) + '</g><circle cx="14" cy="13" r="5.6"/>' + face( 14, 13, 5.6 ) + '</g>' +
				steam( 27.5, 0 ) + steam( 32, 1 ) +
				'<path d="M23 27H36.5V32.5a5.5 5.5 0 0 1 -5.5 5.5H28.5a5.5 5.5 0 0 1 -5.5 -5.5Z" fill="var(--bg, #fbfaf8)"/><path d="M36.5 29.2h1.4a2.6 2.6 0 0 1 0 5.2H36"/><path d="M21 41H38.5"/>';
		} else if ( d === 'afternoon' ) {
			body = '<g class="a-sky-rays">' + [ 0, 45, 90, 135, 180, 225, 270, 315 ].map( function ( a ) { return ray( 19, 15, a, 8.4, 11 ); } ).join( '' ) + '</g><circle cx="19" cy="15" r="6.2"/>' + face( 19, 15, 6.2 ) +
				'<path class="a-sky-cloud" d="M25.4 33.6h12.2a3.6 3.6 0 0 0 .2 -7.2a5.2 5.2 0 0 0 -9.8 -1.4a4.3 4.3 0 0 0 -2.6 8.6z" fill="var(--bg, #fbfaf8)"/>';
		} else if ( d === 'evening' ) {
			body = '<g class="a-sky-set">' + [ 180, 225, 270, 315, 0, 90, 135, 45 ].map( function ( a ) { return ray( 13, 32, a, 7.4, 9.4 ); } ).join( '' ) + '<circle cx="13" cy="32" r="5.4"/>' + face( 13, 32, 5.4 ) + '</g>' +
				moon( 29, 14, 0.78 ) + star( 39, 31, 2, 1 );
		} else {
			body = moon( 20, 23, 1.05 ) +
				star( 35, 7, 3, 1 ) + star( 9, 7, 2.4, 2 ) + star( 39, 29, 2, 3 );
		}
		var house = '';
		return '<svg class="a-sky a-sky-' + d + '" width="' + s + '" height="' + s + '" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + house + '</svg>';
	}
	function endLine() {
		return { morning: __( 'Have a lovely morning.', 'stubli' ), afternoon: __( 'Enjoy the rest of your afternoon.', 'stubli' ), evening: __( 'Have a calm evening.', 'stubli' ), night: __( 'Sleep well.', 'stubli' ) }[ daypart() ];
	}
	document.addEventListener( 'visibilitychange', function () { document.documentElement.classList.toggle( 'a-hidden', document.hidden ); } );
	// A phone can keep the app open for days. When you come back to it and the
	// site has a newer Stubli, offer a reload (never forced: you may be mid-post).
	var verChecked = Date.now();
	function checkVersion() {
		if ( document.hidden || ! B.version || Date.now() - verChecked < 10 * 60 * 1000 || document.querySelector( '.a-update' ) ) { return; }
		verChecked = Date.now();
		send( 'GET', 'app-version', null ).then( function ( r ) {
			if ( ! r || ! r.version || r.version === B.version || document.querySelector( '.a-update' ) ) { return; }
			var bar = document.createElement( 'div' );
			bar.className = 'a-update'; bar.setAttribute( 'role', 'status' );
			bar.innerHTML = '<span>' + esc( __( 'Stubli has been updated.', 'stubli' ) ) + '</span><button type="button" class="a-text-btn">' + esc( __( 'Reload', 'stubli' ) ) + '</button>';
			bar.querySelector( 'button' ).addEventListener( 'click', function () { location.reload(); } );
			document.body.appendChild( bar );
		}, function () {} );
	}
	// The Playground demo says so on every screen, with the way to a real Stubli.
	if ( B.demo && B.demo.text ) {
		var demoBar = document.createElement( 'div' );
		demoBar.className = 'a-demo'; demoBar.setAttribute( 'role', 'note' );
		demoBar.innerHTML = '<span>' + esc( B.demo.text ) + '</span><a href="' + esc( B.demo.url ) + '" target="_blank" rel="noopener">' + esc( B.demo.link ) + ' →</a>';
		document.body.insertBefore( demoBar, document.body.firstChild );
		document.documentElement.classList.add( 'a-has-demo' );
		// Ana's friends are made up: their sites don't exist, so say so instead of opening an error page.
		document.addEventListener( 'click', function ( e ) {
			var a = e.target.closest && e.target.closest( 'a[href]' );
			if ( a && /\.example$/.test( a.hostname ) ) { e.preventDefault(); toast( B.demo.friends ); }
		}, true );
	}
	document.addEventListener( 'visibilitychange', checkVersion );
	window.addEventListener( 'focus', checkVersion );
	window.addEventListener( 'pageshow', function ( e ) { if ( e.persisted ) { verChecked = 0; checkVersion(); } } );
	function greeting() {
		var part = { morning: __( 'Good morning', 'stubli' ), afternoon: __( 'Good afternoon', 'stubli' ), evening: __( 'Good evening', 'stubli' ), night: __( 'Good evening', 'stubli' ) }[ daypart() ];
		// After midnight, a softer hello (the smiling moon stays).
		if ( new Date().getHours() < 5 ) { return B.name ? _f( __( 'Still up, %s?', 'stubli' ), B.name ) : __( 'Still up?', 'stubli' ); }
		return part + ( B.name ? ', ' + B.name : '' );
	}

	/* ── REST with nonce refresh ── */
	function refreshNonce() {
		return fetch( B.ajax + '?action=rest-nonce', { credentials: 'same-origin' } ).then( function ( r ) {
			return r.ok ? r.text() : Promise.reject();
		} ).then( function ( n ) { if ( /^[a-f0-9]{10}$/.test( n.trim() ) ) { B.nonce = n.trim(); } } );
	}
	// Asked together (0.85.0): what warmBar() is about to ask for comes in one answer. Each part is used once; anything
	// missing, or asked for after you've changed something, is asked for by itself as before.
	var warm = null;
	function warmTogether( paths ) {
		var w = warm = { left: paths.slice(), p: send( 'GET', 'together', null ).catch( function () { return {}; } ) };
		setTimeout( function () { if ( warm === w ) { warm = null; } }, 8000 );
	}
	function send( method, path, body, onProgress, retried ) {
		if ( method !== 'GET' ) { warm = null; }
		var at = warm && 'GET' === method ? warm.left.indexOf( path ) : -1;
		if ( at > -1 ) {
			warm.left.splice( at, 1 );
			return warm.p.then( function ( all ) { return all && Object.prototype.hasOwnProperty.call( all, path ) ? all[ path ] : send( method, path, body, onProgress, retried ); } );
		}
		return new Promise( function ( resolve, reject ) {
			var x = new XMLHttpRequest();
			var parts = String( path ).split( '?' );
			x.open( method, B.rest + parts[ 0 ] + ( parts[ 1 ] ? ( B.rest.indexOf( '?' ) > -1 ? '&' : '?' ) + parts[ 1 ] : '' ) );
			x.setRequestHeader( 'X-WP-Nonce', B.nonce );
			x.withCredentials = true;
			if ( body == null ) { body = null; } else if ( ! ( body instanceof FormData ) ) { x.setRequestHeader( 'Content-Type', 'application/json' ); body = JSON.stringify( body ); }
			if ( onProgress && x.upload ) { x.upload.onprogress = function ( e ) { if ( e.lengthComputable ) { onProgress( e.loaded / e.total ); } }; }
			x.onload = function () {
				var d = null;
				try { d = JSON.parse( x.responseText ); } catch ( e ) {}
				if ( x.status >= 200 && x.status < 300 ) { return resolve( d ); }
				if ( x.status === 403 && d && d.code === 'rest_cookie_invalid_nonce' && ! retried ) {
					return refreshNonce().then( function () { resolve( send( method, path, body instanceof FormData ? body : JSON.parse( body ), onProgress, true ) ); }, function () { sessionEnded(); reject( { message: __( 'Your session ended. Please sign in again and try once more.', 'stubli' ) } ); } );
				}
				// Signed out (WordPress answers 401 to someone not signed in): the app's own sign-in, not WordPress's page (0.61.2).
				if ( x.status === 401 && ( ! d || /^rest_/.test( d.code || '' ) ) ) { sessionEnded(); }
				reject( { message: ( d && d.message ) || __( 'Something went wrong on the way. Try again in a moment.', 'stubli' ), code: d && d.code } );
			};
			x.onerror = function () { reject( { message: __( 'No connection right now. Try again when you\'re back online.', 'stubli' ), code: 'offline' } ); };
			// Uploads get a time limit, so a host that stalls never leaves "Sharing…" hanging with no word (0.51.3).
			if ( body instanceof FormData ) {
				x.timeout = 180000;
				x.ontimeout = function () { reject( { message: __( 'Your site took too long to answer, so the upload stopped. Check your connection and try again.', 'stubli' ), code: 'timeout' } ); };
			}
			x.send( body );
		} );
	}

	/* ── Photos: load, thumbnail, crop (re-encoding drops location data) ── */
	// Tall (2:3, the shape most cameras take) since 0.45.16 (Celestine 5 Nov: a camera photo lost its top and bottom in Portrait).
	var RATIOS = { portrait: 4 / 5, tall: 2 / 3, square: 1, landscape: 3 / 2 };
	// Shown small under each shape's name (Celestine 5 Nov).
	var RATIO_TEXT = { portrait: '4:5', tall: '2:3', square: '1:1', landscape: '3:2' };
	function loadImage( file ) {
		if ( window.createImageBitmap ) {
			return createImageBitmap( file, { imageOrientation: 'from-image' } ).catch( function () { return loadViaImg( file ); } );
		}
		return loadViaImg( file );
	}
	function loadViaImg( file ) {
		return new Promise( function ( resolve, reject ) {
			var u = URL.createObjectURL( file ), img = new Image();
			img.onload = function () { resolve( img ); };
			img.onerror = function () { URL.revokeObjectURL( u ); reject( new Error( 'unreadable' ) ); };
			img.src = u;
		} );
	}
	function dims( img ) { return { w: img.width || img.naturalWidth, h: img.height || img.naturalHeight }; }
	function toBlob( canvas, q ) {
		return new Promise( function ( resolve ) { canvas.toBlob( resolve, 'image/jpeg', q ); } );
	}
	function draw( img, sx, sy, sw, sh, W, H ) {
		var c = document.createElement( 'canvas' );
		c.width = Math.round( W ); c.height = Math.round( H );
		var g = c.getContext( '2d' );
		g.imageSmoothingQuality = 'high';
		g.drawImage( img, sx, sy, sw, sh, 0, 0, c.width, c.height );
		return c;
	}
	function makeThumb( file ) {
		return loadImage( file ).then( function ( img ) {
			var d = dims( img ), s = Math.min( 1, 720 / Math.max( d.w, d.h ) );
			var c = draw( img, 0, 0, d.w, d.h, d.w * s, d.h * s );
			if ( img.close ) { img.close(); }
			return toBlob( c, 0.8 );
		} ).then( function ( b ) { return URL.createObjectURL( b ); } );
	}
	function cropped( file, ratio ) {
		return loadImage( file ).then( function ( img ) {
			var d = dims( img ), r = RATIOS[ ratio ], cw, ch;
			if ( d.w / d.h > r ) { ch = d.h; cw = d.h * r; } else { cw = d.w; ch = d.w / r; }
			var s = Math.min( 1, 2048 / Math.max( cw, ch ) );
			var c = draw( img, ( d.w - cw ) / 2, ( d.h - ch ) / 2, cw, ch, cw * s, ch * s );
			if ( img.close ) { img.close(); }
			return toBlob( c, 0.88 );
		} );
	}

	/* ── Videos: up to a minute, location removed before upload, cover picture made here ── */
	var MAX_VIDEO = 60;
	var LOC_ATOMS = [ '©xyz', 'loci', 'gps ' ];
	function isVideo( f ) { return /^video\//.test( f.type || '' ) || /\.(mp4|mov|m4v)$/i.test( f.name || '' ); }
	// Whether this site's host takes this kind of video (WordPress.com Personal takes none).
	function canVideo( type ) { return ( B.videoTypes || [] ).indexOf( type ) >= 0; }
	function videoType( f ) { return /^video\//.test( f.type || '' ) ? f.type : ( /\.mov$/i.test( f.name || '' ) ? 'video/quicktime' : 'video/mp4' ); }
	function pickAccept() { return 'image/*' + ( ( B.videoTypes || [] ).length ? ',' + B.videoTypes.join( ',' ) : '' ); }
	function fmtDur( s ) { s = Math.round( s ); return Math.floor( s / 60 ) + ':' + ( '0' + ( s % 60 ) ).slice( -2 ); }
	function fmtMB( b ) { return ( b / 1048576 ).toFixed( b < 10485760 ? 1 : 0 ) + ' MB'; }
	function readAt( file, off, len ) { return file.slice( off, off + len ).arrayBuffer().then( function ( b ) { return new Uint8Array( b ); } ); }
	function u32( u, p ) { return ( ( u[ p ] << 24 ) >>> 0 ) + ( u[ p + 1 ] << 16 ) + ( u[ p + 2 ] << 8 ) + u[ p + 3 ]; }
	function typeAt( u, p ) { return String.fromCharCode( u[ p ], u[ p + 1 ], u[ p + 2 ], u[ p + 3 ] ); }
	function boxAt( u, p, end ) {
		if ( p + 8 > end ) { return null; }
		var len = u32( u, p ), hl = 8;
		if ( len === 1 ) { if ( p + 16 > end ) { return null; } len = u32( u, p + 8 ) * 4294967296 + u32( u, p + 12 ); hl = 16; } else if ( len === 0 ) { len = end - p; }
		if ( len < hl || p + len > end ) { return null; }
		return { len: len, type: typeAt( u, p + 4 ), hl: hl };
	}
	function setFree( u, p ) { u[ p + 4 ] = 102; u[ p + 5 ] = 114; u[ p + 6 ] = 101; u[ p + 7 ] = 101; }
	function scrubBoxes( u, start, end ) {
		var n = 0, p = start, b;
		while ( ( b = boxAt( u, p, end ) ) ) {
			if ( LOC_ATOMS.indexOf( b.type ) > -1 ) { setFree( u, p ); n++; }
			else if ( [ 'moov', 'trak', 'udta', 'mdia', 'minf', 'edts' ].indexOf( b.type ) > -1 ) { n += scrubBoxes( u, p + b.hl, p + b.len ); }
			else if ( b.type === 'meta' ) { n += scrubMeta( u, p + b.hl, p + b.len ); }
			p += b.len;
		}
		return n;
	}
	function scrubMeta( u, start, end ) {
		if ( typeAt( u, start + 4 ) !== 'hdlr' ) { start += 4; }
		var n = 0, loc = {}, p = start, b, q, i, count, ksz, name, k;
		while ( ( b = boxAt( u, p, end ) ) ) {
			if ( b.type === 'keys' ) {
				q = p + b.hl + 4; count = u32( u, q ); q += 4;
				for ( i = 1; i <= count && q + 8 <= p + b.len; i++ ) {
					ksz = u32( u, q ); if ( ksz < 8 ) { break; }
					name = ''; for ( k = q + 8; k < q + ksz; k++ ) { name += String.fromCharCode( u[ k ] ); }
					if ( /location/i.test( name ) ) { loc[ i ] = true; }
					q += ksz;
				}
			}
			p += b.len;
		}
		p = start;
		while ( ( b = boxAt( u, p, end ) ) ) {
			if ( b.type === 'ilst' ) {
				var it, qe = p + b.len; q = p + b.hl;
				while ( ( it = boxAt( u, q, qe ) ) ) {
					if ( loc[ u32( u, q + 4 ) ] || LOC_ATOMS.indexOf( it.type ) > -1 ) { setFree( u, q ); n++; }
					q += it.len;
				}
			} else if ( LOC_ATOMS.indexOf( b.type ) > -1 ) { setFree( u, p ); n++; }
			p += b.len;
		}
		return n;
	}
	function blankCoords( u ) {
		// Last safety net: any ISO 6709 coordinates left in the metadata become zeros.
		var s = '', i; for ( i = 0; i < u.length; i++ ) { s += String.fromCharCode( u[ i ] ); }
		var re = /[+-]\d{2}\.\d{2,}[+-]\d{3}\.\d{2,}(?:[+-]\d+(?:\.\d+)?)?\//g, m;
		while ( ( m = re.exec( s ) ) ) { for ( i = m.index; i < m.index + m[ 0 ].length; i++ ) { if ( u[ i ] >= 48 && u[ i ] <= 57 ) { u[ i ] = 48; } } }
	}
	function stripLocation( file ) {
		var parts = [], off = 0, size = file.size;
		function next() {
			if ( off + 8 > size ) { return Promise.resolve( new Blob( parts, { type: file.type || 'video/mp4' } ) ); }
			return readAt( file, off, 16 ).then( function ( h ) {
				var b = boxAt( h, 0, Math.min( 16, size - off ) ) || ( function () { var l = u32( h, 0 ); return { len: l === 1 ? u32( h, 8 ) * 4294967296 + u32( h, 12 ) : l === 0 ? size - off : l, type: typeAt( h, 4 ), hl: l === 1 ? 16 : 8 }; }() );
				if ( b.len < 8 ) { return Promise.reject( new Error( 'bad box' ) ); }
				var start = off; off += b.len;
				if ( [ 'moov', 'udta', 'meta' ].indexOf( b.type ) > -1 && b.len <= 64 * 1048576 ) {
					return readAt( file, start, b.len ).then( function ( u ) {
						if ( b.type === 'meta' ) { scrubMeta( u, b.hl, u.length ); } else { scrubBoxes( u, b.hl, u.length ); }
						blankCoords( u ); parts.push( u ); return next();
					} );
				}
				parts.push( file.slice( start, Math.min( off, size ) ) );
				return next();
			} );
		}
		return next();
	}
	function findBox( u, start, end, path ) {
		var p = start, b;
		while ( ( b = boxAt( u, p, end ) ) ) {
			if ( b.type === path[ 0 ] ) { return path.length === 1 ? { p: p, b: b } : findBox( u, p + b.hl, p + b.len, path.slice( 1 ) ); }
			p += b.len;
		}
		return null;
	}
	function moovOf( file ) {
		var off = 0;
		function next() {
			if ( off + 8 > file.size ) { return Promise.reject( new Error( 'no moov' ) ); }
			return readAt( file, off, 16 ).then( function ( h ) {
				var l = u32( h, 0 ), t = typeAt( h, 4 ), len = l === 1 ? u32( h, 8 ) * 4294967296 + u32( h, 12 ) : l === 0 ? file.size - off : l;
				if ( len < 8 ) { return Promise.reject( new Error( 'bad box' ) ); }
				if ( t === 'moov' ) { return readAt( file, off, len ); }
				off += len; return next();
			} );
		}
		return next();
	}
	// When this browser can't decode the video (e.g. HEVC in Firefox), read its
	// length and shape from the file and use a plain cover picture.
	function videoInfoFromFile( file ) {
		return moovOf( file ).then( function ( u ) {
			var mv = findBox( u, 8, u.length, [ 'mvhd' ] );
			if ( ! mv ) { return Promise.reject( new Error( 'no mvhd' ) ); }
			var q = mv.p + mv.b.hl, v1 = u[ q ] === 1, ts = u32( u, q + ( v1 ? 20 : 12 ) ), du = v1 ? u32( u, q + 24 ) * 4294967296 + u32( u, q + 28 ) : u32( u, q + 16 );
			var w = 1080, h = 1350, p = 8, b;
			while ( ( b = boxAt( u, p, u.length ) ) ) {
				if ( b.type === 'trak' ) {
					var tk = findBox( u, p + b.hl, p + b.len, [ 'tkhd' ] );
					if ( tk ) { var e = tk.p + tk.b.len, tw = u32( u, e - 8 ) / 65536, th = u32( u, e - 4 ) / 65536; if ( tw > 0 && th > 0 ) { w = tw; h = th; break; } }
				}
				p += b.len;
			}
			var s = Math.min( 1, 1080 / Math.max( w, h ) ), c = document.createElement( 'canvas' ), g;
			c.width = Math.round( w * s ); c.height = Math.round( h * s ); g = c.getContext( '2d' );
			g.fillStyle = '#3a2f26'; g.fillRect( 0, 0, c.width, c.height );
			var r = Math.min( c.width, c.height ) * 0.09; g.fillStyle = 'rgba(255,255,255,.85)';
			g.beginPath(); g.moveTo( c.width / 2 - r * 0.6, c.height / 2 - r ); g.lineTo( c.width / 2 + r, c.height / 2 ); g.lineTo( c.width / 2 - r * 0.6, c.height / 2 + r ); g.closePath(); g.fill();
			return toBlob( c, 0.86 ).then( function ( poster ) {
				return { duration: ts ? du / ts : 0, w: w, h: h, poster: poster, thumb: URL.createObjectURL( poster ), url: URL.createObjectURL( file ), plain: true };
			} );
		} );
	}
	function videoInfo( file ) {
		return new Promise( function ( resolve, reject ) {
			var url = URL.createObjectURL( file ), v = document.createElement( 'video' ), done = false;
			v.muted = true; v.playsInline = true; v.setAttribute( 'playsinline', '' ); v.preload = 'auto';
			var fail = function () { if ( ! done ) { done = true; URL.revokeObjectURL( url ); reject( new Error( 'unreadable' ) ); } };
			var timer = setTimeout( fail, 8000 );
			v.addEventListener( 'error', fail );
			v.addEventListener( 'loadedmetadata', function () { v.currentTime = Math.min( 0.5, ( v.duration || 1 ) / 2 ); } );
			var tries = 0;
			v.addEventListener( 'seeked', function () {
				if ( done ) { return; }
				var w = v.videoWidth, h = v.videoHeight, s = Math.min( 1, 1440 / Math.max( w, h ) );
				if ( ! w || ! h ) { return fail(); }
				var c = document.createElement( 'canvas' ); c.width = Math.round( w * s ); c.height = Math.round( h * s );
				var g = c.getContext( '2d' ); g.drawImage( v, 0, 0, c.width, c.height );
				// A browser that can read the file but not decode it draws an empty frame.
				var t = document.createElement( 'canvas' ); t.width = t.height = 16; var tg = t.getContext( '2d' ); tg.drawImage( c, 0, 0, 16, 16 );
				var px = tg.getImageData( 0, 0, 16, 16 ).data, lit = 0;
				for ( var i = 0; i < px.length; i += 4 ) { if ( px[ i + 3 ] > 0 && px[ i ] + px[ i + 1 ] + px[ i + 2 ] > 24 ) { lit++; } }
				if ( lit < 3 ) { if ( ++tries < 2 ) { v.currentTime = Math.min( 2, ( v.duration || 2 ) * 0.6 ); return; } return fail(); }
				toBlob( c, 0.86 ).then( function ( poster ) {
					done = true; clearTimeout( timer );
					resolve( { duration: v.duration, w: w, h: h, poster: poster, thumb: URL.createObjectURL( poster ), url: url } );
				} );
			} );
			v.src = url;
		} );
	}

	/* ── State ── */
	var post = null;
	// New post starts on the collection used last time (Celestine, 29 Oct), or None.
	function lastColl() {
		var cols = B.collections || [], last = null;
		try { last = localStorage.getItem( 'stubli-last-coll' ); } catch ( e ) {}
		if ( null !== last && ( cols.indexOf( last ) > -1 || ( '' === last && B.noneOk ) ) ) { return last; }
		return cols[ 0 ] || '';
	}
	function newPost() {
		post = { photos: [], current: 0, ratio: 'portrait', caption: '', collection: lastColl(), newCollection: '', addingCollection: ! ( B.collections && B.collections.length ) && ! B.noneOk, note: false, noteText: '', audience: 'everyone', linkOpen: false, altsChecked: false, busy: false, error: '' };
	}
	var journal = { title: store.get( 'stubli-journal-title' ) || '', html: store.get( 'stubli-journal-html' ) || jTextToHtml( store.get( 'stubli-journal-draft' ) ), visibility: store.get( 'stubli-journal-vis' ) || 'everyone', collection: store.get( 'stubli-journal-coll' ) || '', tile: store.get( 'stubli-journal-tile' ) || 'photo', topic: +store.get( 'stubli-journal-topic' ) || 0, tool: '', busy: false, error: '', uploading: 0, photos: [], pending: {} };
	try { journal.photos = JSON.parse( store.get( 'stubli-journal-photos' ) || '[]' ) || []; } catch ( e ) { journal.photos = []; }
	journal.did = +( store.get( 'stubli-journal-did' ) || 0 ) || 0;
	function saveJournalDraft() { store.set( 'stubli-journal-title', journal.title || '' ); store.set( 'stubli-journal-html', journal.html ); store.del( 'stubli-journal-draft' ); store.set( 'stubli-journal-photos', JSON.stringify( journal.photos ) ); }

	/* ── Keep your place (0.61.1) ── */
	// Each screen opens at the top, but going back (the browser's or the phone's Back, or a screen's own
	// Back arrow) returns to where you were. Positions are kept per history entry and per screen, in
	// memory and in sessionStorage (only numbers, and only for this tab).
	var scr = { at: null, entry: '', pos: {}, pending: null, back: null, n: 0, t: 0 };
	try { scr.pos = JSON.parse( sessionStorage.getItem( 'stubli-scroll' ) || '{}' ) || {}; } catch ( e ) { scr.pos = {}; }
	try { if ( 'scrollRestoration' in history ) { history.scrollRestoration = 'manual'; } } catch ( e ) {}
	function reducedMotion() { return !! ( window.matchMedia && matchMedia( '(prefers-reduced-motion: reduce)' ).matches ); }
	function scrTo( y ) { try { window.scrollTo( { top: y, left: 0, behavior: 'instant' } ); } catch ( e ) { window.scrollTo( 0, y ); } }
	function scrEntry() { var s = history.state; return s && typeof s === 'object' && s.stubliPlace ? s.stubliPlace : ''; }
	function scrId() { return Date.now().toString( 36 ) + '-' + ( ++scr.n ); }
	function scrKeep( k, y ) { delete scr.pos[ k ]; scr.pos[ k ] = y; }
	function scrSave() {
		if ( null === scr.at || ( scr.pending && scr.pending.h === scr.at ) ) { return; }
		var y = Math.max( 0, Math.round( window.scrollY || 0 ) ), e = scr.entry; // history.state may already be the next entry's
		scrKeep( 'r:' + scr.at, y );
		if ( e ) { scrKeep( 'e:' + e, y ); }
		clearTimeout( scr.t );
		scr.t = setTimeout( function () {
			try {
				var k = Object.keys( scr.pos );
				while ( k.length > 60 ) { delete scr.pos[ k.shift() ]; }
				sessionStorage.setItem( 'stubli-scroll', JSON.stringify( scr.pos ) );
			} catch ( er ) {}
		}, 300 );
	}
	function scrRestore() {
		var p = scr.pending;
		if ( ! p ) { return; }
		if ( p.h !== scr.at || Date.now() > p.until ) { scr.pending = null; return; }
		var max = Math.max( 0, document.documentElement.scrollHeight - window.innerHeight );
		scrTo( Math.min( p.y, max ) );
		if ( max >= p.y - 1 ) { scr.pending = null; }
	}
	// Decides where a screen opens: at the top for a new visit, where you were when going back.
	function placeScroll( h ) {
		var e = scrEntry(), back = scr.back && scr.back.h === h && Date.now() - scr.back.t < 1500;
		scr.back = null;
		if ( h === scr.at ) { if ( ! scr.pending ) { scrTo( 0 ); } return; } // The same screen drawn again, as before.
		if ( null !== scr.at ) { scrSave(); }
		scr.at = h; scr.pending = null;
		var y = 0;
		if ( e && undefined !== scr.pos[ 'e:' + e ] ) { y = scr.pos[ 'e:' + e ]; } else if ( e || back ) { y = scr.pos[ 'r:' + h ] || 0; }
		if ( ! e ) {
			// A new history entry: name it, so coming back to it can find its place.
			e = scrId();
			try { var st = history.state && typeof history.state === 'object' ? Object.assign( {}, history.state ) : {}; st.stubliPlace = e; history.replaceState( st, '', location.href ); } catch ( er ) {}
		}
		scr.entry = e;
		if ( y > 0 ) { scr.pending = { h: h, y: y, until: Date.now() + 2500 }; } else { scrTo( 0 ); }
	}
	window.addEventListener( 'scroll', function () {
		if ( scr.raf ) { return; }
		scr.raf = requestAnimationFrame( function () { scr.raf = 0; scrSave(); } );
	}, { passive: true } );
	// Screens that load their posts after opening grow taller: try again until the place is there.
	if ( window.ResizeObserver ) { new ResizeObserver( scrRestore ).observe( document.body ); }
	// Once you scroll or tap yourself, the app stops moving the page for you.
	[ 'wheel', 'touchstart', 'pointerdown', 'keydown' ].forEach( function ( t ) { window.addEventListener( t, function () { scr.pending = null; }, { capture: true, passive: true } ); } );
	document.addEventListener( 'click', function ( ev ) {
		var a = ev.target && ev.target.closest ? ev.target.closest( 'a[href^="#"]' ) : null;
		if ( ! a ) { return; }
		// A screen's own Back arrow (or Close) steps back to the screen behind it, where you were (0.66.0, below).
		if ( a.parentNode && a.parentNode.classList && a.parentNode.classList.contains( 'a-head' ) && a === a.parentNode.firstElementChild ) {
			if ( ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.shiftKey ) { return; }
			ev.preventDefault();
			navBack( a.getAttribute( 'href' ) );
			return;
		}
		// The bar's tabs remember where you were in each (0.65.0, below).
		var bt = a.closest( '.a-bar' ) ? a.getAttribute( 'href' ).slice( 1 ) : '';
		if ( TABS.indexOf( bt ) > -1 && ! ev.defaultPrevented && ! ev.metaKey && ! ev.ctrlKey && ! ev.shiftKey ) { ev.preventDefault(); tmTap( bt ); }
	}, true );

	/* ── Each tab keeps its place (0.65.0) ── */
	// Like Instagram: Home, Letters, What's new and You each keep their own trail of screens. Tapping another tab opens
	// the screen you last left there, scrolled where you were, with Back leading through that tab's own screens. Since
	// 0.70.0 the bar is only on the tabs' start screens, so that screen is always the tab's start (see tmTap). Tapping
	// the tab you're on goes to its start (and forgets the deeper place); at its start, to the top. A screen opened from
	// several tabs (a friend's page, a Library) belongs to the tab it was opened from. The composer (Post, Setup) keeps
	// nothing. Kept in memory and in sessionStorage for this tab only (screen addresses and numbers), forgotten on sign-out.
	var TABS = [ 'home', 'letters', 'whatsnew', 'you' ];
	var tm = { cur: '', st: {}, idx: 0, restored: '', restoring: false };
	( function () {
		try {
			var d = JSON.parse( sessionStorage.getItem( 'stubli-tabs' ) || 'null' );
			if ( ! d || typeof d !== 'object' ) { return; }
			tm.cur = TABS.indexOf( d.cur ) > -1 || d.cur === 'none' ? d.cur : '';
			TABS.forEach( function ( t ) {
				var s = d.st && Array.isArray( d.st[ t ] ) ? d.st[ t ] : [];
				s = s.filter( function ( x ) { return x && typeof x.h === 'string' && x.h.length < 300 && ! /[<>"]/.test( x.h ) && typeof x.e === 'string' && x.e.length < 40 && typeof x.i === 'number'; } );
				if ( s.length ) { tm.st[ t ] = s.slice( -30 ); }
			} );
		} catch ( e ) {}
	}() );
	function tmSave() { try { sessionStorage.setItem( 'stubli-tabs', JSON.stringify( { cur: tm.cur, st: tm.st } ) ); } catch ( e ) {} }
	function tmForget() { tm.st = {}; tm.restored = ''; try { sessionStorage.removeItem( 'stubli-tabs' ); } catch ( e ) {} }
	// A tab's start screen: '' and 'home' are Home's.
	function tmRoot( h ) { return h === '' || h === 'home' ? 'home' : ( TABS.indexOf( h ) > -1 ? h : '' ); }
	// The tab a screen always belongs to, whatever it was opened from ('none': the composer, nothing to remember).
	function tmFixed( h ) { return tmRoot( h ) || ( /^letters\//.test( h ) ? 'letters' : ( /^(new|new\/details|setup|posted)$/.test( h ) ? 'none' : '' ) ); }
	// A screen opened straight from an address, with nothing before it to go by.
	function tmGuess( h ) { return /^(friend|comments)\//.test( h ) || h === 'discover' ? 'home' : 'you'; }
	function tmState() { var s = history.state; return s && typeof s === 'object' ? s : {}; }
	// Before a screen is drawn: which tab it belongs to, and its place in that tab's trail.
	function tmNote( h ) {
		var st = tmState(), t = tmFixed( h ), e = st.stubliPlace || '';
		if ( ! t ) { t = TABS.indexOf( st.stubliTab ) > -1 || st.stubliTab === 'none' ? st.stubliTab : ( tm.cur || tmGuess( h ) ); }
		var fresh = typeof st.stubliIdx !== 'number', i = ! fresh ? st.stubliIdx : ( null !== nav.rep ? nav.rep : tm.idx + 1 );
		// Opened afresh (not a reload): what was before this screen in history isn't known, so nothing is stepped back to.
		var boot = nav.boot; nav.boot = false;
		if ( boot && fresh ) { nav.h = {}; }
		navNote( i, h, fresh && null === nav.rep ); nav.rep = null;
		if ( st.stubliTab !== t || st.stubliIdx !== i ) {
			try { var ns = Object.assign( {}, st ); ns.stubliTab = t; ns.stubliIdx = i; history.replaceState( ns, '', location.href ); } catch ( er ) {}
		}
		tm.idx = i; tm.cur = t;
		tm.restored = tm.restoring ? e : ( tm.restored === e ? e : '' ); tm.restoring = false;
		if ( t !== 'none' && e ) {
			var s = tm.st[ t ] || [], at = -1;
			// A new step (or a screen replaced) ends the trail's screens that were at or past its place in history.
			if ( fresh && ! boot ) { s = s.filter( function ( x ) { return x.i < i; } ); }
			s.forEach( function ( x, k ) { if ( x.e === e ) { at = k; } } );
			// A screen already in the trail, reached again by a link (a screen's own Back arrow): the trail goes back to it.
			if ( at < 0 ) { s.forEach( function ( x, k ) { if ( at < 0 && x.h === h ) { at = k; } } ); if ( at > -1 ) { s[ at ].e = e; } }
			if ( at > -1 ) { s = s.slice( 0, at + 1 ); s[ at ].h = h; s[ at ].i = i; } else if ( tmRoot( h ) ) { s = [ { h: h, e: e, i: i } ]; } else { s.push( { h: h, e: e, i: i } ); }
			while ( s.length > 30 ) { s.splice( 1, 1 ); }
			tm.st[ t ] = s;
		}
		tmSave();
	}
	// A screen that sent you on elsewhere at once (location.replace) is no place to come back to.
	function tmDrop( e ) {
		var s = tm.st[ tm.cur ];
		if ( s && s.length && s[ s.length - 1 ].e === e ) { s.pop(); tmSave(); }
	}
	// This screen's address changed in place (history.replaceState): remember the new one.
	function tmSetHere( h ) {
		var s = tm.st[ tm.cur ], e = scrEntry();
		if ( s && s.length && s[ s.length - 1 ].e === e ) { s[ s.length - 1 ].h = h; tmSave(); }
	}
	// The screen before this one in its tab, for a screen's own Back arrow ('' if none).
	function tmPrev() {
		var s = tm.st[ tm.cur ] || [], e = scrEntry();
		for ( var k = s.length - 1; k > 0; k-- ) { if ( s[ k ].e === e ) { return '#' + ( s[ k - 1 ].h || 'home' ); } }
		return '';
	}
	// The tab lit in the bar on a screen that belongs to the tab it was opened from.
	function tmBar( def ) { return TABS.indexOf( tm.cur ) > -1 ? tm.cur : def; }
	function tmTap( t ) {
		var h = ( location.hash || '#home' ).slice( 1 );
		if ( t === tm.cur || ( TABS.indexOf( tm.cur ) < 0 && tmRoot( h ) === t ) ) {
			if ( tmRoot( h ) === t ) {
				// At Home's start and already at the top: refresh, like Instagram (0.66.0, audit L1).
				if ( 'home' === t && window.scrollY < 2 ) { ptrRefresh(); return; }
				// At the tab's start: to the top, as before.
				scr.pending = null;
				try { window.scrollTo( { top: 0, left: 0, behavior: reducedMotion() ? 'instant' : 'smooth' } ); } catch ( er ) { window.scrollTo( 0, 0 ); }
				return;
			}
			return tmToStart( t );
		}
		// The bar is only on the tabs' start screens (0.70.0), so a tab is only ever left from its start: another tab opens
		// at its start, scrolled where you left it. A deeper screen still in its trail (reached through a link from another
		// tab, such as a letter opened from a friend's page) isn't opened again.
		var s = ( tm.st[ t ] || [] ).filter( function ( x, k ) { return 0 === k && tmRoot( x.h ) === t; } );
		if ( ! s.length ) { location.hash = '#' + t; return; }
		tmOpen( t, s );
	}
	// Back to the tab's start: through history when the tab's screens are the last ones in it (Back then leaves the tab,
	// as from its start), else as a new visit. Either way the deeper place is forgotten.
	function tmToStart( t ) {
		var s = tm.st[ t ] || [], e = scrEntry(), k = -1, ok;
		s.forEach( function ( x, n ) { if ( x.e === e ) { k = n; } } );
		ok = k > 0 && tmRoot( s[ 0 ].h ) === t && s[ k ].i === tm.idx;
		for ( var n = 1; ok && n <= k; n++ ) { ok = s[ n ].i === s[ n - 1 ].i + 1; }
		if ( ok ) { tm.st[ t ] = s.slice( 0, 1 ); tmSave(); history.go( s[ 0 ].i - s[ k ].i ); return; }
		tm.st[ t ] = []; tmSave();
		location.hash = '#' + t;
	}
	// Opens a tab's trail again: its screens go back into history (with their places), so Back leads through them.
	function tmOpen( t, s ) {
		if ( ! tmRoot( s[ 0 ].h ) ) { s.unshift( { h: t, e: '', i: 0 } ); }
		scrSave(); scr.at = null; scr.pending = null;
		var was = ( location.hash || '#home' ).slice( 1 );
		s.forEach( function ( x ) {
			x.e = x.e || scrId(); x.i = ++tm.idx;
			try { history.pushState( { stubliPlace: x.e, stubliTab: t, stubliIdx: x.i }, '', '#' + x.h ); } catch ( er ) {}
			navNote( x.i, x.h, true );
			noteMove( was, x.h ); was = x.h;
		} );
		tm.st[ t ] = s; tm.cur = t; tm.restoring = true;
		if ( /^friend\//.test( was ) ) { fr.fresh = true; } // Check the friend is still there.
		route();
	}
	// A remembered place whose post or person is gone: the tab's start instead.
	function tmGone() {
		var e = scrEntry();
		if ( ! e || e !== tm.restored || TABS.indexOf( tm.cur ) < 0 ) { return false; }
		tm.restored = '';
		var s = tm.st[ tm.cur ] || [];
		if ( s.length && s[ s.length - 1 ].e === e && ! tmRoot( s[ s.length - 1 ].h ) ) { tmToStart( tm.cur ); } else { goReplace( '#' + tm.cur ); }
		return true;
	}
	// Screens that change state on their way through a tab only did so on hashchange; restoring a tab replays them.
	window.addEventListener( 'popstate', function () {
		// Two history entries with the same address (a tab's trail opened again): hashchange doesn't fire between them.
		var h = ( location.hash || '#home' ).slice( 1 );
		if ( h === scr.at && scrEntry() && scrEntry() !== scr.entry ) { scrSave(); scr.at = null; route(); }
	} );

	/* ── Back steps back (0.66.0) ── */
	// Like Instagram: a screen's own Back arrow, Close or Cancel removes the screen instead of adding one, so the phone's
	// back-swipe afterwards never returns to the screen you just left. The app keeps a small list of the screens in this
	// browser tab's history (by their place in it, addresses only, in sessionStorage). When Back's screen is the one
	// underneath, it steps back (history.back()); otherwise it replaces this screen (location.replace), adding nothing.
	// The composer (Post, its Journal side and the Shared screen), Edit post and Edit profile leave no trace when closed or
	// finished, and closing the composer returns to where it was opened.
	var nav = { h: {}, rep: null, after: null, done: null, boot: true, backAt: 0 };
	try {
		( function ( d ) {
			if ( d && typeof d === 'object' ) { Object.keys( d ).forEach( function ( k ) { var x = d[ k ]; if ( /^\d{1,9}$/.test( k ) && typeof x === 'string' && x.length < 300 && ! /[<>"]/.test( x ) ) { nav.h[ k ] = x; } } ); }
		}( JSON.parse( sessionStorage.getItem( 'stubli-nav' ) || 'null' ) ) );
	} catch ( e ) {}
	function navSave() {
		try {
			var k = Object.keys( nav.h ).map( Number ).sort( function ( a, b ) { return a - b; } );
			while ( k.length > 60 ) { delete nav.h[ k.shift() ]; }
			sessionStorage.setItem( 'stubli-nav', JSON.stringify( nav.h ) );
		} catch ( e ) {}
	}
	// A screen at place i in history; a new step (fresh) forgets the steps that were ahead of it.
	function navNote( i, h, fresh ) {
		if ( fresh ) { Object.keys( nav.h ).forEach( function ( k ) { if ( +k > i ) { delete nav.h[ k ]; } } ); }
		nav.h[ i ] = h; navSave();
	}
	function navKey( h ) { return String( h || '' ).replace( /^#/, '' ) || 'home'; }
	// Replaces this screen in history instead of adding a step (every location.replace in the app goes through here).
	function goReplace( to ) {
		if ( to !== location.hash ) { nav.rep = tm.idx; tmDrop( scrEntry() ); }
		location.replace( to );
	}
	// A screen's own Back arrow or Close: the screen underneath when it is the one asked for, else this screen replaced.
	// Back always answers (0.74.2, iPhone check: in a letter, after its name was tapped, three taps on Back did nothing):
	// if stepping back hasn't left this screen's address a moment later (the step was missing or had the same address),
	// this screen is replaced by the one asked for.
	function navBack( to ) {
		var u = nav.h[ tm.idx - 1 ];
		if ( undefined !== u && navKey( u ) === navKey( to ) ) {
			var from = location.hash, t = Date.now();
			nav.backAt = t;
			history.back();
			setTimeout( function () { if ( nav.backAt === t && location.hash === from ) { nav.backAt = 0; goReplace( to ); } }, 500 );
			return;
		}
		scr.back = { h: navKey( to ), t: Date.now() };
		goReplace( to );
	}
	// Leaves a run of screens (the composer, an editor) so none of them stays in history: back to the screen before
	// them, or, with `to`, on to `to` in their place (the screen before them when it is `to` already).
	var COMPOSE = /^(new|new\/details|journal|posted)$/;
	function navExit( re, to ) {
		var cur = tm.idx, k = cur;
		while ( undefined !== nav.h[ k - 1 ] && re.test( nav.h[ k - 1 ] ) ) { k--; }
		var base = nav.h[ k - 1 ];
		if ( undefined !== base && ( ! to || navKey( base ) === navKey( to ) ) ) { history.go( k - 1 - cur ); return; }
		to = to || cameFrom;
		if ( k < cur ) { nav.after = { t: Date.now(), to: to }; history.go( k - cur ); return; }
		goReplace( to );
	}
	// The composer is done: the Shared (or Published) screen takes its place in history, and Back from it returns to
	// where the composer was opened.
	function navDone( args ) {
		nav.done = args;
		if ( COMPOSE.test( navKey( location.hash ) ) ) { navExit( COMPOSE, '#posted' ); } else { doneView.apply( null, args ); }
	}

	/* ── Router ── */
	// For a moment after a screen opens, its grey shapes wait before showing (0.78.0, CSS [data-fresh]), so an answer
	// that comes quickly never flashes grey; shapes drawn later (a screen redrawn while it loads) show at once.
	var freshT = 0;
	function fresh() {
		var h = document.documentElement; h.setAttribute( 'data-fresh', '' );
		clearTimeout( freshT ); freshT = setTimeout( function () { h.removeAttribute( 'data-fresh' ); }, 720 );
	}
	function route() {
		fresh();
		var h = ( location.hash || '#home' ).slice( 1 );
		if ( tmState().stubliSheet && ! me.sheet ) { history.back(); return; } // A sheet's step, opened again (a reload): its screen is just behind.
		if ( nav.after ) {
			// On the way out of the composer (navExit): this screen is replaced at once by the one asked for.
			var na = nav.after, ns = tmState(); nav.after = null;
			if ( Date.now() - na.t < 3000 ) {
				if ( typeof ns.stubliIdx === 'number' ) { tm.idx = ns.stubliIdx; }
				if ( navKey( na.to ) !== h ) { goReplace( na.to ); return; }
			}
		}
		placeScroll( h );
		tmNote( h );
		var e = scrEntry();
		routeTo( h );
		if ( ( location.hash || '#home' ).slice( 1 ) !== h && scrEntry() === e ) { tmDrop( e ); }
		scrRestore();
	}
	function routeTo( h ) {
		if ( h !== 'you' ) { me.edit = false; me.renaming = 0; }
		if ( me.sheet && me.sheet.at !== h ) { me.sheet = null; } // A sheet belongs to the screen it opened on.
		if ( cs && me.sheet !== cs ) { cs = null; }
		zm = null; // A zoomed photo belongs to its screen; its step in history, if left behind, is skipped like a sheet's.
		if ( h === 'new' ) { if ( ! post ) { newPost(); } return viewPick(); }
		if ( h === 'posted' ) { if ( nav.done ) { return doneView.apply( null, nav.done ); } goReplace( cameFrom ); return; }
		if ( h === 'new/details' ) { if ( ! post || ! post.photos.length ) { goReplace( '#new' ); return; } return viewDetails(); }
		if ( h === 'journal' ) { return viewJournal( 0 ); }
		if ( /^journal\/\d+$/.test( h ) ) { return viewJournal( +h.split( '/' )[ 1 ] ); }
		if ( h === 'journals' ) { return viewJournals(); }
		if ( h === 'journal-topics' ) { return viewJournalTopics(); }
		if ( h !== 'journal-topics' ) { jt.list = null; }
		if ( h === 'you' ) { return viewYou(); }
		if ( h === 'more' ) { return viewMore(); }
		if ( /^more\//.test( h ) ) { return viewSet( h.slice( 5 ) ); }
		if ( h === 'blocked' ) { return viewBlocked(); }
		if ( h === 'about' ) { return viewAbout(); }
		if ( h === 'look' ) { return viewLook(); }
		if ( h === 'guestbook' ) { return viewGuestbook(); }
		if ( h !== 'library/scan' ) { libStopScan(); }
		if ( ! /^library\/of\//.test( h ) ) { lib.of = null; lib.ofSel = 0; }
		if ( ! /^library\/(new|\d+\/edit)/.test( h ) ) { lib.draft = null; }
		if ( h === 'library' ) { return viewLibrary(); }
		if ( h === 'library/find' ) { return viewLibraryFind(); }
		if ( h === 'library/where' ) { return viewLibraryWhere(); }
		if ( h === 'library/order' ) { return viewLibraryOrder(); }
		if ( h === 'library/add' ) { return viewLibraryKinds(); }
		if ( h === 'library/add/book' ) { return viewLibraryAdd(); }
		if ( /^library\/new\/(game|tool|electronics|other)$/.test( h ) ) { return viewLibraryBookForm( 0, h.split( '/' )[ 2 ] ); }
		if ( /^library\/of\/\d+$/.test( h ) ) { return viewLibraryOf( +h.split( '/' )[ 2 ] ); }
		if ( /^library\/of\/\d+\/ask\/\d+$/.test( h ) ) { return viewLibraryAsk( +h.split( '/' )[ 2 ], +h.split( '/' )[ 4 ] ); }
		if ( h === 'library/new/skill' ) { goReplace( '#about' ); return; } // Skills are a card on your profile since 0.89.0.
		if ( h === 'library/scan' ) { return viewLibraryScan(); }
		if ( h === 'library/new' ) { return viewLibraryBookForm( 0, 'book' ); }
		if ( /^library\/\d+$/.test( h ) ) { return viewLibraryBook( +h.split( '/' )[ 1 ] ); }
		if ( /^library\/\d+\/edit$/.test( h ) ) { return viewLibraryBookForm( +h.split( '/' )[ 1 ] ); }
		if ( h === 'links' ) { fav.draft = null; fav.gdraft = null; return viewLinks(); }
		if ( h === 'links/new' ) { return viewFavEdit( -1 ); }
		if ( /^links\/\d+$/.test( h ) ) { return viewFavEdit( +h.split( '/' )[ 1 ] ); }
		if ( h === 'links/groups' ) { return viewFavGroups(); }
		if ( h === 'arrange' ) { return viewArrange(); }
		if ( /^arrange\/\d+$/.test( h ) ) { return viewPins( +h.split( '/' )[ 1 ] ); }
		if ( /^note\/\d+$/.test( h ) ) { goReplace( '#letters' ); return; }
		if ( h === 'letters' ) { return viewLetters(); }
		if ( h === 'letters/new' ) { return viewNewLetter(); }
		var lw = /^letters\/(.+)\/write(?:\/(\d|s))?$/.exec( h ); if ( lw ) { return viewWrite( decodeURIComponent( lw[ 1 ] ), lw[ 2 ] || '' ); }
		if ( /^letters\//.test( h ) ) { return viewThread( decodeURIComponent( h.slice( 8 ) ) ); }
		if ( h === 'feedback' ) { return viewFeedback(); }
		if ( h === 'import' ) { if ( imp && ( imp.state === 'done' || imp.state === 'empty' ) ) { imp = null; } return viewImport(); }
		if ( h === 'discover' ) { pp.ask = 0; pp.menu = 0; pp.msg = ''; return viewDiscover(); }
		if ( h === 'discover/add' ) { return viewAddPeople(); }
		// From the 'You're following' screen: Following with that site's Unfollow open (0.58.2).
		if ( /^discover\/unfollow\/\d+$/.test( h ) ) { pp.ask = +h.split( '/' )[ 2 ]; return viewDiscover(); }
		if ( h === 'whatsnew' ) { return viewWhatsNew(); }
		if ( h === 'setup' ) { return viewSetup(); }
		if ( h === 'homescreen' ) { return viewHomeScreen(); }
		if ( /^edit\/\d+$/.test( h ) ) { return viewEdit( +h.split( '/' )[ 1 ] ); }
		if ( /^post\/\d+$/.test( h ) ) { return viewPost( +h.split( '/' )[ 1 ] ); }
		if ( /^comments\/\d+$/.test( h ) ) { return viewComments( +h.split( '/' )[ 1 ] ); }
		// A friend's page in the app (0.63.0), and one of their photos larger.
		if ( /^friend\/\d+(\/[pj]?\d+)?$/.test( h ) ) { return viewFriend( +h.split( '/' )[ 1 ], h.split( '/' )[ 2 ] || '' ); }
		if ( ! location.hash && ! B.setupDone && ! store.get( 'stubli-setup-later' ) ) { goReplace( '#setup' ); return; }
		return viewHome();
	}
	// Back buttons return to the tab you came from (audit #22).
	var cameFrom = '#you';
	function noteMove( was, now ) {
		if ( [ 'home', 'discover', 'letters', 'whatsnew', 'you', 'more' ].indexOf( was ) > -1 ) { cameFrom = '#' + was; }
		// A friend's page goes Back to the screen it was opened from; opened again from elsewhere, it is fetched afresh.
		// Back from a screen their page opened (their Library, a letter) keeps the tab you were on and what was fetched.
		var back = /^friend\/(\d+)$/.exec( now );
		if ( /^friend\/\d+$/.test( was ) && /^(library\/of\/\d+|letters\/[^/]+(?:\/write(?:\/(?:\d|s))?)?)$/.test( now ) ) { fr.leftTo = now; }
		else if ( fr.leftTo && was === fr.leftTo && now === was + '/write' ) { fr.leftTo = now; } // An empty conversation opens as a new letter (0.89.0).
		else if ( back && fr.leftTo && was === fr.leftTo && +back[ 1 ] === fr.id && fr.d ) { fr.leftTo = ''; }
		else if ( /^friend\//.test( now ) && ! /^friend\//.test( was ) ) { fr.from = '#' + ( was || 'home' ); fr.fresh = true; fr.tab = ''; fr.leftTo = ''; }
		else if ( ! /^friend\//.test( now ) && now !== fr.leftTo ) { fr.leftTo = ''; }
		var ph = /^friend\/(\d+)\/[pj]?\d+$/.exec( now );
		if ( ph ) { fr.photoBack = /^friend\//.test( was ) || ! was ? '#friend/' + ph[ 1 ] : '#' + was; }
	}
	window.addEventListener( 'hashchange', function ( e ) {
		var was = ( e.oldURL || '' ).split( '#' )[ 1 ];
		noteMove( was === undefined ? 'home' : was, ( location.hash || '' ).slice( 1 ) );
	} );
	window.addEventListener( 'hashchange', function () { nav.backAt = 0; } ); // Back left this address: nothing to answer for.
	window.addEventListener( 'hashchange', route );

	// The bar only on the tabs' start screens (0.70.0, Celestine 19 Dec 2026, from the real Instagram app): Home, Letters,
	// What's new and You (with its collection tabs and your grid). Every other screen hides it and has its own Back arrow:
	// a friend's page, the Posts list, People, Settings, Guest book, Favourites, Library, Journal, Comments, a
	// letter, the composer and the editors. This replaces 0.66.0's 'the bar stays on screens for looking'. The app's frame
	// knows whether this screen has the bar, so a screen without it keeps no empty room at its foot.
	function barMark() {
		var on = !! root.querySelector( '.a-bar' );
		root.classList.toggle( 'a-has-bar', on );
		document.documentElement.classList.toggle( 'a-bar-on', on );
	}
	if ( window.MutationObserver ) { new MutationObserver( barMark ).observe( root, { childList: true } ); }
	function bar( active ) {
		appBadge( B.unread );
		var items = [
			[ 'home', '#home', __( 'Home', 'stubli' ), 'home', __( 'Home', 'stubli' ) ],
			[ 'letters', '#letters', __( 'Letters', 'stubli' ), 'mail', __( 'Letters', 'stubli' ) ],
			[ 'new', '#new', __( 'New post', 'stubli' ), 'plus', _x( 'Post', 'tab', 'stubli' ) ],
			[ 'whatsnew', '#whatsnew', __( 'What\'s new', 'stubli' ), 'news', __( 'What\'s new', 'stubli' ) ],
			[ 'you', '#you', __( 'Profile', 'stubli' ), 'you', __( 'Profile', 'stubli' ) ]
		];
		return '<div class="a-bar"><nav aria-label="' + esc( __( 'Stubli', 'stubli' ) ) + '">' + items.map( function ( i ) {
			var waiting = B.waiting || 0, mail = i[ 0 ] === 'letters' && ( B.unread || 0 ) > 0, dot = mail || ( i[ 0 ] === 'whatsnew' && waiting > 0 );
			return '<a href="' + esc( i[ 1 ] ) + '"' + ( i[ 0 ] === active ? ' aria-current="page"' : '' ) + ' aria-label="' + esc( mail ? __( 'Letters, new ones waiting', 'stubli' ) : i[ 2 ] + ( dot ? ', ' + _f( __( '%s waiting for your OK', 'stubli' ), waiting ) : '' ) ) + '"><span class="a-bar-i">' + icon( i[ 3 ], 24 ) + ( dot ? '<span class="a-dot" aria-hidden="true"></span>' : '' ) + '</span><span class="a-bar-l" aria-hidden="true">' + esc( i[ 4 ] ) + '</span></a>';
		} ).join( '' ) + '</nav></div>';
	}

	/* ── Home ── */
	function isStandalone() { return ( window.matchMedia && matchMedia( '(display-mode: standalone)' ).matches ) || navigator.standalone; }
	/* ── Which phone, which browser (0.76.0, wording for every phone) ── */
	// Steps to put Stubli on the Home Screen are told for the phone and browser in hand: Safari's ⋯ only to Safari, the
	// Android menu only to Android, and a computer is told to open Stubli on the phone. An iPad in Safari says it is a Mac,
	// so a Mac with a touch screen counts as an iPad.
	function plat() {
		var ua = navigator.userAgent || '', ipad = /ipad/i.test( ua ) || ( /macintosh/i.test( ua ) && navigator.maxTouchPoints > 1 );
		var os = /iphone|ipod/i.test( ua ) ? 'iPhone' : ipad ? 'iPad' : /android/i.test( ua ) ? 'android' : 'computer';
		var ios = os === 'iPhone' || os === 'iPad';
		return { os: os, ios: ios, phone: os !== 'computer', safari: ios && ! /crios|fxios|edgios|opios|gsa\/|duckduckgo|brave/i.test( ua ), samsung: /samsungbrowser/i.test( ua ) };
	}
	function appAddress() { return String( B.home || '' ).replace( /^https?:\/\//, '' ).replace( /\/$/, '' ) + '/app'; }
	// One sentence: how to put Stubli on the Home Screen from here. "Add to Home Screen" is spelt as each phone spells it.
	function howToAdd() {
		var p = plat(), b = function ( t ) { return '<strong>' + t + '</strong>'; };
		// Safari on iOS 26 keeps Share in a menu: behind ⋯ in one layout, behind the icon in the address bar in another
		// (seen on Celestine's iPhone, 20 Dec). "Safari's menu" holds for both.
		if ( p.safari ) { return _f( __( 'Open Safari\'s menu, then Share, then %s.', 'stubli' ), b( __( 'Add to Home Screen', 'stubli' ) ) ); }
		if ( p.ios ) { return _f( __( 'Open your browser\'s menu, then Share, then %s.', 'stubli' ), b( __( 'Add to Home Screen', 'stubli' ) ) ); }
		if ( p.samsung ) { return _f( __( 'Open the menu ≡, then %s, then %s.', 'stubli' ), b( __( 'Add page to', 'stubli' ) ), b( __( 'Home screen', 'stubli' ) ) ); }
		if ( p.os === 'android' ) { return _f( __( 'Open your browser\'s menu ⋮, then choose %s or %s.', 'stubli' ), b( __( 'Add to Home screen', 'stubli' ) ), b( __( 'Install app', 'stubli' ) ) ); }
		return _f( __( 'On your phone, open %s, then add it to your home screen.', 'stubli' ), b( esc( appAddress() ) ) );
	}
	// Android's browsers hand over their own install question (Chrome, Edge, Samsung Internet): kept, and asked when the
	// person taps the button. iPhone browsers have nothing like it, so there the steps are told (0.81.0).
	var hs = { ask: null, done: false };
	window.addEventListener( 'beforeinstallprompt', function ( e ) { e.preventDefault(); hs.ask = e; if ( location.hash === '#homescreen' ) { viewHomeScreen(); } } );
	window.addEventListener( 'appinstalled', function () { store.set( 'stubli-installed', '1' ); hs.ask = null; hs.done = true; if ( location.hash === '#homescreen' ) { viewHomeScreen(); } } );
	/* ── Put Stubli on your home screen: a screen of its own, right after setup (0.81.0, Celestine 29 Dec) ── */
	function hsSteps() {
		var p = plat(), b = function ( t ) { return '<strong>' + t + '</strong>'; }, add = b( __( 'Add to Home Screen', 'stubli' ) );
		if ( p.ios ) {
			return [ p.safari ? __( 'Open Safari\'s menu, next to the address', 'stubli' ) : __( 'Open your browser\'s menu', 'stubli' ), _f( __( 'Tap %s, then %s if you see it', 'stubli' ), b( __( 'Share', 'stubli' ) ), b( __( 'View More', 'stubli' ) ) ), _f( __( 'Tap %s, then %s', 'stubli' ), add, b( __( 'Add', 'stubli' ) ) ) ];
		}
		if ( p.samsung ) { return [ __( 'Open the menu ≡', 'stubli' ), _f( __( 'Tap %s', 'stubli' ), b( __( 'Add page to', 'stubli' ) ) ), _f( __( 'Choose %s', 'stubli' ), b( __( 'Home screen', 'stubli' ) ) ) ]; }
		return [ __( 'Open your browser\'s menu ⋮', 'stubli' ), _f( __( 'Choose %s or %s', 'stubli' ), b( __( 'Add to Home screen', 'stubli' ) ), b( __( 'Install app', 'stubli' ) ) ) ];
	}
	function viewHomeScreen() {
		var p = plat(), done = hs.done, art = '<div class="a-hs-art" aria-hidden="true"><span></span><span class="is-us"><img src="' + esc( iconUrl() ) + '" alt=""><small>Stubli</small></span><span></span><span></span></div>';
		if ( isStandalone() ) { goReplace( '#home' ); return; }
		var body = art;
		if ( done ) {
			body += '<h1 class="a-su-title" tabindex="-1">' + __( 'Now open Stubli from your home screen', 'stubli' ) + '</h1><p class="muted">' + ( p.ios ? __( 'Sign in there once more. After that, it opens like any app.', 'stubli' ) : __( 'It opens like any app. You can close this page.', 'stubli' ) ) + '</p>' +
				'<div class="a-su-foot"><button type="button" class="a-text-btn a-hs-later" data-hs-go>' + __( 'Stay in the browser for now', 'stubli' ) + '</button></div>';
		} else if ( ! p.phone ) {
			body += '<h1 class="a-su-title" tabindex="-1">' + homeTitle() + '</h1><p class="muted">' + _f( __( 'On your phone, open %s and sign in. Stubli shows you the rest there.', 'stubli' ), '<strong>' + esc( appAddress() ) + '</strong>' ) + '</p>' +
				'<div class="a-su-foot"><button type="button" class="a-btn wide" data-hs-go>' + __( 'Open my feed', 'stubli' ) + '</button></div>';
		} else {
			body += '<h1 class="a-su-title" tabindex="-1">' + homeTitle() + '</h1><p class="muted">' + ( p.ios ? _f( __( 'It opens like an app, and it\'s how Stubli can tell this %s when a friend writes to you.', 'stubli' ), p.os ) : __( 'It opens like an app, one tap away.', 'stubli' ) ) + '</p>' +
				( hs.ask ? '' : '<ol class="a-hs-steps">' + hsSteps().map( function ( t ) { return '<li><span>' + t + '</span></li>'; } ).join( '' ) + '</ol>' ) +
				'<div class="a-su-foot">' + ( hs.ask ? '<button type="button" class="a-btn wide" data-hs-ask>' + __( 'Add to home screen', 'stubli' ) + '</button>' : '<button type="button" class="a-btn wide" data-hs-did>' + __( 'I\'ve added it', 'stubli' ) + '</button>' ) +
				'<button type="button" class="a-text-btn a-hs-later" data-hs-go>' + __( 'Not now', 'stubli' ) + '</button></div>';
		}
		root.innerHTML = '<main class="a-compose a-su a-hs" id="main">' + body + '</main>';
		var h1 = $( '.a-su-title' ); if ( h1 ) { h1.focus(); }
		var go = $( '[data-hs-go]' ), did = $( '[data-hs-did]' ), ask = $( '[data-hs-ask]' );
		go.addEventListener( 'click', function () { hs.done = false; goReplace( '#home' ); } );
		if ( did ) { did.addEventListener( 'click', function () { store.set( 'stubli-installed', '1' ); store.set( 'stubli-hs-line', '1' ); hs.done = true; viewHomeScreen(); } ); }
		if ( ask ) { ask.addEventListener( 'click', function () { var e = hs.ask; hs.ask = null; e.prompt(); e.userChoice.then( function ( r ) { if ( r.outcome === 'accepted' ) { store.set( 'stubli-installed', '1' ); hs.done = true; } viewHomeScreen(); } ); } ); }
	}
	function iconUrl() { var l = document.querySelector( 'link[rel="apple-touch-icon"]' ); return l ? l.href : ''; }
	function homeTitle() { return plat().phone ? __( 'Put Stubli on your home screen', 'stubli' ) : __( 'Put Stubli on your phone', 'stubli' ); }
	/* ── Settings: a short list in groups, like Instagram's (0.84.0; until then a stack of cards) ── */
	// Each row opens a screen of its own. A row says what it is set to, so most visits end at the list.
	var st = { d: null, busy: false, msg: '' };
	function setLoad() {
		return send( 'GET', 'settings', null ).then( function ( d ) {
			st.d = d;
			if ( location.hash === '#more' ) { $$( '[data-set-val]' ).forEach( function ( v ) { v.textContent = setVal( v.dataset.setVal ); } ); }
			else if ( /^#more\/(comments|break)$/.test( location.hash ) ) { setDraw(); }
		}, function ( e ) { if ( ! st.d ) { st.msg = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); if ( /^#more\/(comments|break)$/.test( location.hash ) ) { setDraw(); } } } );
	}
	// Shown as changed at once; put back if it can't be saved. The focus returns to the control you used.
	function setSave( change, said, id ) {
		var was = Object.assign( {}, st.d ), done = function ( d, msg ) { st.busy = false; st.d = d; st.msg = msg; setDraw(); var f = document.getElementById( id ); if ( f ) { f.focus( { preventScroll: true } ); } };
		Object.assign( st.d, change ); st.busy = true; st.msg = ''; setDraw();
		send( 'POST', 'settings', change ).then( function ( d ) { done( d, said ); }, function ( e ) { done( was, ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ) ); } );
	}
	function setVal( k ) {
		var d = st.d, on = function ( v ) { return v ? _x( 'On', 'setting', 'stubli' ) : _x( 'Off', 'setting', 'stubli' ); };
		if ( k === 'library' ) { return on( B.library ); }
		if ( k === 'look' ) { return ( su.d ? su.d.mode : B.mode ) === 'paper' ? __( 'Paper', 'stubli' ) : __( 'Light', 'stubli' ); }
		if ( ! d ) { return ''; }
		if ( k === 'comments' ) { return d.who_can_comment === 'following' ? __( 'People you follow', 'stubli' ) : __( 'Friends of friends', 'stubli' ); }
		return on( { 'break': d.on_break, news: d.news, counts: d.counts }[ k ] );
	}
	function setRow( ic, label, href, val ) {
		var out = /^https?:/.test( href );
		return '<li><a class="a-set-row" href="' + esc( href ) + '"' + ( out && href !== B.home ? ' target="_blank" rel="noopener"' : '' ) + '>' + icon( ic, 22 ) + '<span class="a-set-l">' + esc( label ) + '</span>' +
			( val ? '<span class="a-set-v" data-set-val="' + val + '">' + esc( setVal( val ) ) + '</span>' : '' ) + ( out ? '<span class="a-set-out" aria-hidden="true">↗</span>' : icon( 'chev', 18 ) ) + '</a></li>';
	}
	function setGroup( title, rows ) { return '<section class="a-set"><h2>' + esc( title ) + '</h2><ul role="list">' + rows.join( '' ) + '</ul></section>'; }
	function viewMore() {
		root.innerHTML = arrangeHead( '#you', __( 'Settings', 'stubli' ) ) + '<main class="a-main a-sets" id="main">' +
			setGroup( __( 'How you use Stubli', 'stubli' ), [
				setRow( 'news', __( 'Notifications', 'stubli' ), '#more/notifications' ),
				setRow( 'shelf', __( 'Library', 'stubli' ), '#library', 'library' ),
				setRow( 'photo', __( 'Bring your photos from Instagram', 'stubli' ), '#import' ),
				setRow( 'save', __( 'Download your photos and words', 'stubli' ), '#more/download' ),
				setRow( 'move', __( 'Move to another site', 'stubli' ), '#more/move' )
			].concat( isStandalone() ? [] : [ setRow( 'phone', homeTitle(), '#more/homescreen' ) ] ) ) +
			setGroup( __( 'Who can reach you', 'stubli' ), [
				setRow( 'bubble', __( 'Comments', 'stubli' ), '#more/comments', 'comments' ),
				setRow( 'block', __( 'Blocked and muted', 'stubli' ), '#blocked' ),
				setRow( 'pause', __( 'Take a break', 'stubli' ), '#more/break', 'break' )
			] ) +
			setGroup( __( 'How your page looks', 'stubli' ), [
				setRow( 'page', __( 'See your page', 'stubli' ), B.home ),
				setRow( 'drop', __( 'Colour and reading mode', 'stubli' ), '#look', 'look' )
			] ) +
			setGroup( __( 'Help and about', 'stubli' ), [
				setRow( 'help', __( 'Help', 'stubli' ), 'https://stubli.app/help/' ),
				setRow( 'mail', __( 'Send feedback', 'stubli' ), '#feedback' ),
				setRow( 'people', __( 'Tell a friend about Stubli', 'stubli' ), '#more/friend' ),
				setRow( 'mark', __( 'News from Stubli', 'stubli' ), '#more/news', 'news' ),
				setRow( 'counts', __( 'Anonymous counts', 'stubli' ), '#more/counts', 'counts' ),
				setRow( 'heart', __( 'Support Stubli', 'stubli' ), SUPPORT_URL ),
				setRow( 'gear', __( 'Advanced settings', 'stubli' ), B.settings )
			] ) +
			'<p class="a-help a-set-foot">' + __( 'Your name, photo and bio are under Edit profile. Advanced settings open your WordPress dashboard.', 'stubli' ) + '</p></main>';
		setLoad();
	}
	// The screens behind the rows. help: the page the ? at the top opens.
	function setDefs() {
		return {
			notifications: { t: __( 'Notifications', 'stubli' ), html: summaryCard, bind: function () { bindSummary( redrawSummary ); }, load: function () {
				if ( ! ds.loaded && ! ds.loading ) { ds.loading = true; loadSummary().then( function () { ds.loading = false; if ( location.hash === '#more/notifications' ) { redrawSummary(); } } ); }
			} },
			download: { t: __( 'Download your photos and words', 'stubli' ), help: [ 'moving-and-leaving/download', __( 'downloading everything', 'stubli' ) ], html: keepCard, bind: bindKeep, load: function () {
				if ( ! kp.loaded && ! kp.loading ) { kp.loading = true; send( 'GET', 'archive', null ).then( function ( r ) { kp.ar = r; kp.loaded = true; kp.loading = false; if ( r.state === 'packing' ) { packArchive(); } else if ( location.hash === '#more/download' ) { redrawKeep(); } }, function () { kp.loaded = true; kp.loading = false; } ); }
			} },
			move: { t: __( 'Move to another site', 'stubli' ), help: [ 'moving-and-leaving/move', __( 'moving to another site', 'stubli' ) ], html: moveCard, bind: bindMove, load: function () {
				var again = function () { if ( location.hash === '#more/move' ) { redrawMove(); } };
				if ( ! mv.loaded ) { mv.loaded = true; Promise.all( [ send( 'GET', 'move/link', null ), send( 'GET', 'move/in', null ) ] ).then( function ( r ) { mv.out = r[ 0 ]; mv.inState = r[ 1 ]; if ( r[ 1 ].state === 'moving' ) { runMove( again ); } again(); }, function () {} ); }
			} },
			comments: { t: __( 'Comments', 'stubli' ), html: whoCard, bind: bindWho, load: setLoad },
			'break': { t: __( 'Take a break', 'stubli' ), html: breakCard, bind: bindBreak, load: setLoad },
			news: { t: __( 'News from Stubli', 'stubli' ), html: newsCard, bind: function () { bindNews( setDraw ); }, load: function () {
				if ( ! nw.loadedMore ) { nw.loadedMore = true; loadNews().then( function () { if ( location.hash === '#more/news' ) { setDraw(); } } ); }
			} },
			counts: { t: __( 'Anonymous counts', 'stubli' ), html: countsCard, bind: function () { bindCounts( setDraw ); countsJump(); }, load: function () {
				if ( ! cn.loaded && ! cn.loading ) { cn.loading = true; loadCounts().then( function () { cn.loading = false; if ( location.hash === '#more/counts' ) { setDraw(); } } ); }
			} },
			friend: { t: __( 'Tell a friend about Stubli', 'stubli' ), html: friendCard, bind: bindFriend },
			homescreen: { t: homeTitle(), html: function () { return '<section class="a-card"><p>' + howToAdd() + ' ' + __( 'It opens like an app, without the browser around it.', 'stubli' ) + '</p></section>'; } }
		};
	}
	function viewSet( key ) {
		var defs = setDefs(), s = Object.prototype.hasOwnProperty.call( defs, key ) ? defs[ key ] : null;
		if ( ! s || ( key === 'homescreen' && isStandalone() ) ) { goReplace( '#more' ); return; }
		if ( st.at !== key ) { st.at = key; st.msg = ''; }
		root.innerHTML = '<header class="a-head"><a class="a-text-btn" href="' + esc( tmPrev() || '#more' ) + '" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + '</a><h1>' + esc( s.t ) + '</h1>' + ( s.help ? helpLink( s.help[ 0 ], s.help[ 1 ] ) : '<span></span>' ) + '</header>' +
			'<main class="a-main a-set-page is-' + key + '" id="main">' + s.html() + '</main>';
		if ( s.bind ) { s.bind(); }
		if ( s.load && ! st.drawing ) { s.load(); }
	}
	// The same screen again after a change: where you were, with the focus where it was.
	function setDraw() {
		var m = /^#more\/(\w+)$/.exec( location.hash ); if ( ! m ) { return; }
		var y = window.scrollY, a = document.activeElement, id = a && a.id && root.contains( a ) ? a.id : '';
		st.drawing = true; viewSet( m[ 1 ] ); st.drawing = false;
		scrTo( y );
		var f = id && document.getElementById( id ); if ( f ) { f.focus( { preventScroll: true } ); }
	}
	function setSaid() { return '<p class="a-help" role="status">' + esc( st.msg ) + '</p>'; }
	// Whose comments show at once (the choice the WordPress dashboard has had since the start).
	function whoCard() {
		if ( ! st.d ) { return '<section class="a-card">' + ( st.msg ? setSaid() : '<p class="muted" role="status">' + __( 'Loading…', 'stubli' ) + '</p>' ) + '</section>'; }
		var now = st.d.who_can_comment === 'following' ? 'following' : 'friends_of_friends';
		return '<section class="a-card"><h2>' + __( 'Comments', 'stubli' ) + '</h2><fieldset class="a-set-pick"><legend>' + __( 'Whose comments and guest book entries show straight away', 'stubli' ) + '</legend>' + [
			[ 'friends_of_friends', __( 'Friends of friends', 'stubli' ), __( 'People you follow, and people they follow.', 'stubli' ) ],
			[ 'following', __( 'People you follow', 'stubli' ), __( 'Only the people you follow yourself.', 'stubli' ) ]
		].map( function ( o ) {
			return '<label class="a-check"><span><strong>' + esc( o[ 1 ] ) + '</strong><span class="muted small">' + esc( o[ 2 ] ) + '</span></span><input type="radio" name="a-who" id="a-who-' + o[ 0 ] + '" value="' + o[ 0 ] + '"' + ( now === o[ 0 ] ? ' checked' : '' ) + ( st.busy ? ' disabled' : '' ) + '></label>';
		} ).join( '' ) + '</fieldset><p class="a-help">' + __( 'Everyone else\'s wait for your OK in What\'s new.', 'stubli' ) + '</p>' + setSaid() + '</section>';
	}
	function bindWho() {
		$$( '[name="a-who"]' ).forEach( function ( r ) { r.addEventListener( 'change', function () { setSave( { who_can_comment: r.value }, __( 'Saved.', 'stubli' ), r.id ); } ); } );
	}
	function breakCard() {
		if ( ! st.d ) { return '<section class="a-card">' + ( st.msg ? setSaid() : '<p class="muted" role="status">' + __( 'Loading…', 'stubli' ) + '</p>' ) + '</section>'; }
		return '<section class="a-card"><h2>' + __( 'Take a break', 'stubli' ) + '</h2><label class="a-check"><span><strong>' + __( 'Take a break', 'stubli' ) + '</strong><span class="muted small">' + __( 'Pauses comments, your guest book, letters to you and Library requests. Anyone who tries is told you\'re taking a break. Nothing is deleted, and you can still post.', 'stubli' ) + '</span></span><input type="checkbox" class="a-switch" role="switch" id="a-break"' + ( st.d.on_break ? ' checked' : '' ) + ( st.busy ? ' disabled' : '' ) + '></label>' + setSaid() + '</section>';
	}
	function bindBreak() {
		var t = $( '#a-break' );
		if ( t ) { t.addEventListener( 'change', function () { setSave( { on_break: t.checked }, t.checked ? __( 'You\'re on a break. Turn this off when you\'re back.', 'stubli' ) : __( 'Welcome back. People can reach you again.', 'stubli' ), 'a-break' ); } ); }
	}


	/* ── Blocked and muted (0.67.1, audit B3) ── */
	// Blocked: the sites a quiet block keeps out (comments, guest book, letters), each with Unblock, which brings back
	// what the block hid. Muted: people you still follow whose posts stay out of Home, each with Unmute.
	var bk = { blocked: null, err: '', busy: '' };
	function viewBlocked() {
		var head = arrangeHead( '#more', __( 'Blocked and muted', 'stubli' ) );
		if ( ! bk.blocked || ! pp.loaded ) {
			root.innerHTML = head + '<main class="a-main" id="main">' + ( bk.err ? '<div class="a-notice" role="alert">' + esc( bk.err ) + '</div>' : '<p class="muted" role="status">' + __( 'Loading…', 'stubli' ) + '</p>' ) + '</main>';
			if ( ! bk.err && ! bk.loading ) {
				bk.loading = true;
				Promise.all( [ send( 'GET', 'blocks', null ), send( 'GET', 'follows', null ) ] ).then( function ( r ) {
					bk.loading = false; bk.blocked = Array.isArray( r[ 0 ] ) ? r[ 0 ] : []; pp.list = Array.isArray( r[ 1 ] ) ? r[ 1 ] : []; pp.loaded = true;
					if ( location.hash === '#blocked' ) { viewBlocked(); }
				}, function ( e ) { bk.loading = false; bk.err = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); if ( location.hash === '#blocked' ) { viewBlocked(); } } );
			}
			return;
		}
		var muted = ( pp.list || [] ).filter( function ( f ) { return +f.muted; } );
		root.innerHTML = head + '<main class="a-main" id="main">' +
			'<h2 class="a-label">' + __( 'Blocked', 'stubli' ) + '</h2><p class="muted small" style="margin:-4px 0 10px">' + __( 'Their comments, guest book entries and letters don\'t reach you, and they aren\'t told. Unblock brings back the comments and entries the block hid.', 'stubli' ) + '</p>' +
			( bk.blocked.length ? '<ul class="a-bk-list" role="list">' + bk.blocked.map( function ( o ) {
				return '<li class="a-bk-row"><span class="a-bk-name">' + esc( hostOf( o ) || o ) + '</span><button type="button" class="a-btn quiet" data-unblock="' + esc( o ) + '"' + ( bk.busy === o ? ' disabled' : '' ) + '>' + ( bk.busy === o ? __( 'Unblocking…', 'stubli' ) : __( 'Unblock', 'stubli' ) ) + '<span class="sr"> ' + esc( hostOf( o ) || o ) + '</span></button></li>';
			} ).join( '' ) + '</ul>' : '<p class="muted">' + __( 'Nobody is blocked.', 'stubli' ) + '</p>' ) +
			'<h2 class="a-label" style="margin-top:24px">' + __( 'Muted', 'stubli' ) + '</h2><p class="muted small" style="margin:-4px 0 10px">' + __( 'You still follow them and their letters still arrive, but their posts stay out of your Home. They aren\'t told.', 'stubli' ) + '</p>' +
			( muted.length ? '<ul class="a-bk-list" role="list">' + muted.map( function ( f ) {
				var name = unent( f.name || '' ) || hostOf( f.site_url );
				return '<li class="a-bk-row">' + face( f.avatar_url, name, 36 ) + '<span class="a-bk-name">' + esc( name ) + '</span><button type="button" class="a-btn quiet" data-unmute="' + f.id + '"' + ( bk.busy === 'm' + f.id ? ' disabled' : '' ) + '>' + __( 'Unmute', 'stubli' ) + '<span class="sr"> ' + esc( name ) + '</span></button></li>';
			} ).join( '' ) + '</ul>' : '<p class="muted">' + __( 'Nobody is muted. To mute someone, tap ⋯ on one of their posts in Home.', 'stubli' ) + '</p>' ) +
			'</main>';
		$$( '[data-unblock]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var o = b.dataset.unblock; bk.busy = o; viewBlocked();
			send( 'DELETE', 'blocks?url=' + encodeURIComponent( o ), null ).then( function () {
				bk.busy = ''; bk.blocked = bk.blocked.filter( function ( x ) { return x !== o; } ); viewBlocked();
				toast( _f( __( 'Unblocked %s.', 'stubli' ), hostOf( o ) || o ) );
			}, function ( e ) { bk.busy = ''; viewBlocked(); toast( e.message ); } );
		} ); } );
		$$( '[data-unmute]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var id = +b.dataset.unmute; bk.busy = 'm' + id; viewBlocked();
			setMuted( id, false ).then( function ( f ) { bk.busy = ''; viewBlocked(); toast( _f( __( 'Unmuted %s.', 'stubli' ), unent( f.name || '' ) || hostOf( f.site_url ) ) ); }, function ( e ) { bk.busy = ''; viewBlocked(); toast( e.message ); } );
		} ); } );
	}
	// Mute or unmute someone you follow; Home loads afresh next time, so their posts leave or come back.
	function setMuted( fid, on ) {
		return send( 'PATCH', 'follows/' + fid, { muted: on } ).then( function ( row ) {
			( pp.list || [] ).concat( feed.follows || [] ).forEach( function ( x ) { if ( +x.id === +fid ) { x.muted = on ? 1 : 0; } } );
			if ( fr.d && +fr.d.id === +fid ) { fr.d.muted = on; }
			if ( on ) {
				feed.items = feed.items.filter( function ( x ) { return x.gone || +x.follow !== +fid; } );
				store.set( FEED_KEY, JSON.stringify( feed.items.filter( function ( x ) { return ! x.gone; } ).slice( 0, 20 ) ) );
			} else {
				feed.loaded = false; feed.items = []; feed.page = 1; feed.more = true;
			}
			return row || {};
		} );
	}

	/* ── You: your own profile, like your page (agreed 22 Oct) ── */
	var me = { p: null, loading: false, i: 0, coll: '', inviteOpen: false, edit: false, renaming: 0, sheet: null };
	function loadMe() {
		if ( me.loading ) { return Promise.resolve(); }
		me.loading = true;
		return send( 'GET', 'profile', null ).then( function ( p ) { me.p = p || {}; me.loading = false; }, function () { me.loading = false; me.p = me.p || {}; } );
	}
	function deckOf( p ) {
		return [ { bio: true } ].concat( ( p && p.prompts || [] ).map( function ( c ) { return { q: c.q, a: c.a }; } ), skillsCard( p ) );
	}
	// "I can help with…" (0.89.0): a card of its own after the prompts. Since 0.90.0 a yellow note, the same on every
	// profile, so it reads as a note on a board and not as one more answer. With a rough area it speaks to neighbours.
	function skillsHead( area ) { return area ? __( 'If you live near me, I’m happy to help with…', 'stubli' ) : __( 'I can help with…', 'stubli' ); }
	function skillsCard( p ) { return p && p.skills && p.skills.length ? [ { sk: p.skills, area: p.skills_area || '' } ] : []; }
	function skillsHtml( s, area, act ) { return '<p class="a-pcard-q">' + skillsHead( area ) + '</p><ul class="a-skills' + ( s.length > 3 ? ' is-many' : '' ) + '">' + s.map( function ( x ) { return '<li>' + esc( x ) + '</li>'; } ).join( '' ) + '</ul>' + ( area || act ? '<div class="a-skills-foot">' + ( area ? '<span class="a-skills-area">' + icon( 'place', 16 ) + '<span>' + esc( area ) + '</span></span>' : '' ) + ( act || '' ) + '</div>' : '' ); }
	function stackHtml( deck, i, bioHtml, opts ) {
		var n = deck.length;
		i = ( ( i % n ) + n ) % n;
		var cards = deck.map( function ( c, k ) {
			var pos = ( k - i + n ) % n, front = pos === 0;
			var inner = c.bio ? bioHtml : c.sk ? skillsHtml( c.sk, c.area, opts && opts.help ? opts.help() : '' ) : '<p class="a-pcard-q">' + esc( c.q ) + '</p><p class="a-pcard-a' + ( String( c.a ).length <= 28 ? ' is-short' : String( c.a ).length <= 80 ? ' is-mid' : '' ) + '">' + esc( c.a ) + '</p>' + ( opts && opts.reply ? opts.reply( k - 1 ) : '' );
			return '<div class="a-pcard' + ( c.bio ? ' a-pcard-bio' : c.sk ? ' a-pcard-skills' : ' t-' + ( ( k - 1 ) % 4 ) ) + '" data-pos="' + ( pos > 2 ? 'hide' : pos ) + '"' + ( front ? '' : ' aria-hidden="true" inert' ) + '>' + inner + '</div>';
		} ).join( '' );
		var nav = n > 1 ? '<div class="a-stack-nav"><button type="button" class="a-stack-btn" data-stack-prev aria-label="' + esc( __( 'Previous card', 'stubli' ) ) + '">' + icon( 'back', 18 ) + '</button><span class="a-stack-dots" aria-hidden="true">' + deck.map( function ( _, k ) { return '<span' + ( k === i ? ' class="is-on"' : '' ) + '></span>'; } ).join( '' ) + '</span><button type="button" class="a-stack-btn" data-stack-next aria-label="' + esc( __( 'Next card', 'stubli' ) ) + '">' + icon( 'chev', 18 ) + '</button><span class="sr" aria-live="polite" data-stack-status></span></div>' : '';
		return '<div class="a-stack' + ( n > 1 ? ' is-deck' : '' ) + '" data-stack>' + cards + '</div>' + nav;
	}
	// A swipe or an arrow moves the cards where they lie, as on the page (0.86.0): nothing is drawn again, so the next
	// card slides up and the cover never blinks.
	function bindStack( get, set ) {
		var st = $( '[data-stack]' ); if ( ! st ) { return; }
		var place = function () {
			var cs = $$( '[data-stack] > .a-pcard' ), n = cs.length, i = ( ( get() % n ) + n ) % n;
			cs.forEach( function ( c, k ) {
				var pos = ( k - i + n ) % n;
				c.setAttribute( 'data-pos', pos > 2 ? 'hide' : pos ); c.inert = pos !== 0;
				if ( pos ) { c.setAttribute( 'aria-hidden', 'true' ); } else { c.removeAttribute( 'aria-hidden' ); }
			} );
			$$( '.a-stack-dots span' ).forEach( function ( x, k ) { x.classList.toggle( 'is-on', k === i ); } );
		};
		var go = function ( d ) { if ( $$( '[data-stack] > .a-pcard' ).length < 2 ) { return; } set( get() + d ); place(); var s2 = $( '[data-stack-status]' ), f = $( '.a-pcard[data-pos="0"]' ); if ( s2 && f ) { s2.textContent = f.textContent.slice( 0, 120 ); } };
		var pv = $( '[data-stack-prev]' ), nx = $( '[data-stack-next]' );
		if ( pv ) { pv.addEventListener( 'click', function () { go( -1 ); var b = $( '[data-stack-prev]' ); if ( b ) { b.focus(); } } ); }
		if ( nx ) { nx.addEventListener( 'click', function () { go( 1 ); var b = $( '[data-stack-next]' ); if ( b ) { b.focus(); } } ); }
		var x0 = null, y0 = null;
		st.addEventListener( 'touchstart', function ( e ) { x0 = e.touches[ 0 ].clientX; y0 = e.touches[ 0 ].clientY; }, { passive: true } );
		st.addEventListener( 'touchend', function ( e ) {
			if ( x0 === null ) { return; }
			var dx = e.changedTouches[ 0 ].clientX - x0, dy = e.changedTouches[ 0 ].clientY - y0; x0 = null;
			if ( Math.abs( dx ) > 40 && Math.abs( dx ) > Math.abs( dy ) ) { go( dx < 0 ? 1 : -1 ); }
		} );
	}
	// Your Profile and a friend's are drawn like the page (0.86.0, Celestine 29 Dec: "all stublis should follow"): the cover
	// card with the cards about you behind it, Latest, folder tabs, then two photos across with their names.
	// p: { name, pronouns, avatar, host, bio, link, cover }; acts: beside the name; foot: at the bottom of the card.
	function profCard( p, acts, foot ) {
		var url = p.link && /^https?:\/\//.test( p.link.url || '' ) ? p.link.url : '';
		return ( p.cover ? '<div class="a-prof-cover"><img src="' + esc( p.cover ) + '" alt="" decoding="async"></div>' : '' ) +
			'<div class="a-prof-head">' + face( p.avatar, p.name, p.cover ? 68 : 44 ) + '<div class="a-prof-name"><p><strong>' + esc( p.name ) + '</strong>' + ( p.pronouns ? ' <span class="muted">' + esc( p.pronouns ) + '</span>' : '' ) + '</p>' + ( p.host ? '<small class="muted">' + esc( p.host ) + '</small>' : '' ) + '</div>' + ( acts || '' ) + '</div>' +
			( p.bio || '' ) +
			( url ? '<p class="a-prof-link"><a href="' + esc( url ) + '" target="_blank" rel="me noopener">' + icon( 'link', 16 ) + '<span>' + esc( p.link.text || hostOf( url ) ) + '</span></a></p>' : '' ) + ( foot || '' );
	}
	// The owner's colour, on their cards and the dot under them only; everything you tap stays Moss. Dark or white words,
	// whichever reads, as Setup::readable(). '' (a Stubli older than 0.86.0) leaves them Moss.
	function profColour( hex ) {
		if ( ! /^#[0-9a-f]{6}$/i.test( hex || '' ) ) { return ''; }
		var l = [ 1, 3, 5 ].map( function ( k ) { var v = parseInt( hex.substr( k, 2 ), 16 ) / 255; return v <= .03928 ? v / 12.92 : Math.pow( ( v + .055 ) / 1.055, 2.4 ); } );
		var white = 1.05 / ( .2126 * l[ 0 ] + .7152 * l[ 1 ] + .0722 * l[ 2 ] + .05 ) >= 4.5;
		return ' style="--own:' + hex + ';--own-ink:' + ( white ? '#fff' : '#1d2433' ) + ';--own-far:' + ( white ? '#000' : '#fff' ) + '"';
	}
	// "today", "3 days ago", then the month, as the page says it (stubli_gentle_date).
	function pageWhen( iso ) {
		var t = Date.parse( iso || '' ), d = Math.floor( ( Date.now() - t ) / 86400000 );
		return ! t ? '' : d < 1 ? __( 'today', 'stubli' ) : d < 14 ? gentle( iso ) : new Date( t ).toLocaleDateString( undefined, { month: 'short', year: 'numeric' } );
	}
	// Latest, as the page shows it on a phone: the newest post in one row, and This week, which opens the rest of this
	// week's posts (at most five) in place. rows: { href, src, date, label, coll, note, out }. all: This week has more.
	function latestHtml( first, week, open, all ) {
		if ( ! first ) { return ''; }
		var row = function ( p, top ) {
			var when = pageWhen( p.date );
			return '<a class="a-fr-lrow" href="' + esc( p.href ) + '"' + ( p.out ? ' target="_blank" rel="noopener"' : '' ) + '>' + ( p.src ? '<img src="' + esc( p.src ) + '" alt="" loading="lazy" decoding="async"' + ( p.note ? ' class="is-noted"' : '' ) + '>' : '' ) + // No photo, no box: as on the page (0.86.1).
				
				'<span class="a-fr-ltext"><span class="muted small">' + esc( top ? _f( __( 'Latest · %s', 'stubli' ), when ) : when.charAt( 0 ).toUpperCase() + when.slice( 1 ) ) + '</span>' +
				( p.label ? '<span>' + esc( unent( p.label ) ) + ( p.coll ? ' <span class="muted">' + esc( _f( __( 'in %s', 'stubli' ), p.coll ) ) + '</span>' : '' ) + '</span>' : '' ) + '</span>' + icon( 'chev', 18 ) + '</a>';
		};
		return '<section class="a-fr-latest" data-latest aria-label="' + esc( __( 'Latest', 'stubli' ) ) + '">' + row( first, true ) +
			( week.length ? '<button type="button" class="a-text-btn a-fr-week-b" data-fr-week aria-expanded="' + ( open ? 'true' : 'false' ) + '">' + __( 'This week', 'stubli' ) + icon( 'down', 16 ) + '</button>' +
				( open ? '<ul class="a-fr-week">' + week.map( function ( p ) { return '<li>' + row( p, false ) + '</li>'; } ).join( '' ) + '</ul>' +
					( all ? '<button type="button" class="a-text-btn a-fr-week-all" data-fr-week-all>' + __( 'See everything in All', 'stubli' ) + '</button>' : '' ) : '' ) : '' ) + '</section>';
	}
	// One folder tab with its icon and its name written out: Journal, Guest book, Favourites, Library.
	function placeTab( tag, attrs, ic, label ) { return '<' + tag + ' class="a-ctab a-ctab-named a-you-place" ' + attrs + '>' + icon( ic, 18 ) + '<span>' + esc( label ) + '</span></' + tag + '>'; }
	// You's grid while it loads: grey tiles the shape of the photos that replace them, so nothing moves when they come.
	function youSkel() { var sh = me.coll && mine.shapes ? mine.shapes[ me.coll ] : ''; return '<div class="a-mine-grid has-cap' + ( sh && sh !== 'portrait' ? ' is-' + sh : '' ) + '" aria-hidden="true">' + new Array( 7 ).join( '<span><span class="a-tile-pic"></span><span class="a-tile-cap"></span></span>' ) + '</div>'; }
	function youGrid() {
		if ( ! mine.loaded ) { return youSkel(); }
		// A collection's own posts come from the server when not all posts are loaded yet (0.45.18).
		var own = me.coll && ( mine.more || mine.page > 1 ) ? mine.by[ me.coll ] : null;
		if ( me.coll && ( mine.more || mine.page > 1 ) && ! own ) { loadColl( me.coll ); return youSkel(); }
		if ( own && own.loading && ! own.items.length ) { return youSkel(); }
		var list = youOrder( own ? own.items.slice() : mine.items.filter( function ( i ) { return ! me.coll || i.coll === me.coll; } ) );
		if ( ! list.length ) { return '<div class="a-empty-you">' + smile() + '<p>' + ( me.coll ? _f( __( 'Nothing in %s yet.', 'stubli' ), esc( me.coll ) ) : __( 'Your page is waiting for its first photo.', 'stubli' ) ) + ( '</p><a class="a-btn quiet" href="#new">' + __( 'Post a photo', 'stubli' ) + '</a></div>' ); }
		var firstMissing = mine.items.filter( function ( i ) { return i.missing; } )[ 0 ];
		var shape = me.coll && mine.shapes ? mine.shapes[ me.coll ] : '';
		return ( '' ) + // Descriptions are optional (23 Oct): no reminders.
			'<div class="a-mine-grid has-cap' + ( shape && shape !== 'portrait' ? ' is-' + shape : '' ) + '">' + list.map( function ( i ) {
				if ( i.kind === 'entry' ) { return entryTile( i, true ); }
				if ( i.kind === 'blog' ) { return blogTile( i, true ); }
				var label = ( i.title || ( i.video ? __( 'Video post', 'stubli' ) : __( 'Photo post', 'stubli' ) ) ) + ( i.count > 1 ? _f( __( ', %s photos', 'stubli' ), i.count ) : '' ) + ( i.friends ? __( ', friends only', 'stubli' ) : '' );
				// A tap shows the post, like a friend's photo; Edit is behind its ⋯ (0.66.0, audit M5).
				var pinned = youPinned( i.id );
				return '<a href="#post/' + i.id + '" aria-label="' + esc( label + ( pinned ? ', ' + __( 'Pinned', 'stubli' ) : '' ) ) + '"><span class="a-tile-pic">' + ( i.thumb ? '<img src="' + esc( i.thumb ) + '" alt="" loading="lazy" decoding="async">' : '' ) +
					tileMark( pinned, i.count > 1, !! i.video, true ) +
					( i.friends ? ( '<span class="a-mine-friends" aria-hidden="true">' + __( 'Friends only', 'stubli' ) + '</span>' ) : '' ) + '</span>' + tileCap( i.date, i.title || i.alt ) + '</a>'; // Its month and name, as on the page (0.86.0).
			} ).join( '' ) + '</div>' +
			( mine.more && ! me.coll ? ( '<button type="button" class="a-btn quiet wide" data-mine-more style="margin-top:12px">' + __( 'Show more', 'stubli' ) + '</button>' ) : '' ) +
			( own && own.more ? ( '<button type="button" class="a-btn quiet wide" data-coll-more style="margin-top:12px">' + __( 'Show more', 'stubli' ) + '</button>' ) : '' );
	}
	// A tab of You in your page's order: arranged by hand when you did, else its pins first, as your page shows them.
	function youOrder( list ) {
		var hand = me.coll && mine.orders ? mine.orders[ me.coll ] : null, pins = youPins();
		if ( hand ) { list.sort( function ( a, b ) { return hand.indexOf( a.id ) - hand.indexOf( b.id ); } ); }
		else if ( pins.length ) {
			var at = function ( x ) { var k = pins.indexOf( x.id ); return k < 0 ? pins.length : k; };
			list = list.map( function ( x, k ) { return [ x, k ]; } ).sort( function ( a, b ) { return at( a[ 0 ] ) - at( b[ 0 ] ) || a[ 1 ] - b[ 1 ]; } ).map( function ( x ) { return x[ 0 ]; } );
		}
		return list;
	}
	// Pins belong to a collection: they show (and come first) on that collection's tab, not on All.
	function youPins() { return me.coll && mine.pins && ! ( mine.orders && mine.orders[ me.coll ] ) ? ( mine.pins[ me.coll ] || [] ) : []; }
	function youPinned( id ) { return youPins().indexOf( id ) > -1; }
	function loadColl( c ) {
		var o = mine.by[ c ] = mine.by[ c ] || { items: [], page: 0, more: false, loading: false };
		if ( o.loading ) { return; }
		o.loading = true;
		send( 'GET', 'mine?coll=' + encodeURIComponent( c ) + '&page=' + ( o.page + 1 ), null ).then( function ( r ) {
			o.page++; o.items = o.items.concat( r.items ); o.more = r.more; o.loading = false;
			if ( location.hash === '#you' && me.coll === c ) { swap( '[data-you-grid]', '<div class="a-you-grid" data-you-grid><div data-you-line>' + youLine() + '</div>' + youGrid() + '</div>', bindYouGrid ); }
		}, function () { o.loading = false; o.more = false; } );
	}
	// A journal entry filed in a collection, on paper. It opens in the journal editor.
	// cap: with the line under it, in You's grid (0.69.0).
	function entryTile( i, cap ) {
		var label = _f( __( 'Journal entry: %s', 'stubli' ), i.title || i.words || '' );
		if ( cap ) {
			var pinned = youPinned( i.id );
			return '<a href="#journal/' + i.id + '" class="a-mine-entry" aria-label="' + esc( label + ( pinned ? ', ' + __( 'Pinned', 'stubli' ) : '' ) ) + '"><span class="a-tile-pic">' + entryPaper( i.thumb, i.title, i.words ) + ( pinned ? tileMark( true, false, false, true ) : '' ) + '</span>' + tileCap( i.date, '', true ) + '</a>';
		}
		return '<a href="#journal/' + i.id + '" class="a-mine-entry" aria-label="' + esc( label ) + '">' +
			( i.thumb ? '<img src="' + esc( i.thumb ) + '" alt="" loading="lazy">' : '<span class="a-mine-paper" aria-hidden="true">' + ( i.title ? '<b>' + esc( i.title ) + '</b>' : '' ) + '<span>' + esc( i.words || '' ) + '</span></span>' ) +
			'<span class="a-mine-n" aria-hidden="true">' + icon( 'page', 12 ) + '</span></a>';
	}
	// An older post from a blog that was here before Stubli (0.85.0): its picture, with the page mark. It opens on your page.
	function blogTile( i, cap ) {
		return '<a href="' + esc( i.url ) + '" class="a-mine-blog" target="_blank" rel="noopener" aria-label="' + esc( _f( __( '%s, opens on your page', 'stubli' ), i.title || __( 'Post', 'stubli' ) ) ) + '">' + ( cap ? '<span class="a-tile-pic">' : '' ) +
			'<img src="' + esc( i.thumb ) + '" alt="" loading="lazy" decoding="async"><span class="a-mine-n" aria-hidden="true">' + icon( 'page', 12 ) + '</span>' + ( cap ? '</span>' + tileCap( i.date, i.title || __( 'Post', 'stubli' ) ) : '' ) + '</a>';
	}
	function smile() {
		return '<svg class="a-smile" viewBox="0 0 60 80" width="26" height="35" aria-hidden="true" focusable="false"><path d="M10.5 35.5V52a19.5 19.5 0 0 0 39 0V35.5" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round"/><circle cx="19" cy="15" r="6.2" fill="currentColor"/><circle cx="41" cy="15" r="6.2" fill="currentColor"/></svg>';
	}
	// Collection tabs in You (0.45.24, Celestine 10 Nov): the first five collections, each with a label of up to
	// TAB_CHARS characters (its short label, or the start of its name), in one row with Journal, arrange, Guest book,
	// Favourites and Library. Posts in collections beyond five show in All. Since 0.62.1 (Celestine 18 Dec) labels go up
	// to 10 characters (were 5), every tab writes out its name in one neutral colour, and the row slides sideways.
	var MAX_TABS = 5, TAB_CHARS = 10;
	function chars( text, max ) {
		text = String( text || '' );
		if ( window.Intl && Intl.Segmenter ) { return Array.from( new Intl.Segmenter( undefined, { granularity: 'grapheme' } ).segment( text ), function ( x ) { return x.segment; } ).slice( 0, max ).join( '' ); }
		return Array.from( text ).slice( 0, max ).join( '' );
	}
	function tabLabelHtml( name ) {
		return esc( tabLabel( name ) );
	}
	function tabLabel( name ) {
		var c = ar.list && ar.list.filter( function ( x ) { return x.name === name; } )[ 0 ];
		return chars( c && c.label ? c.label : name, TAB_CHARS );
	}
	// The tab row slides sideways when it's wider than the screen, with a soft fade where more tabs wait.
	// Since 0.71.1 (Celestine 20 Dec: "the favourites tab is not visible"): first the tabs draw a little closer
	// (is-snug) so a row that only just overflows fits whole, names still written out; when it still doesn't fit, a
	// round arrow sits on each side where more tabs wait, a mouse wheel slides the row, and the open tab starts in view.
	// The arrows are for pointer and touch only (hidden from screen readers, out of the Tab order): the tabs themselves
	// are reachable with the keyboard, and the browser brings a focused tab into view.
	function tabEdges() {
		var row = $( '[data-a-tabs]' );
		if ( ! row ) { return; }
		var box = row.parentNode;
		if ( ! box.classList.contains( 'a-ctabs-box' ) ) {
			box = document.createElement( 'div' ); box.className = 'a-ctabs-box' + ( row.classList.contains( 'a-fr-tabs' ) ? ' a-fr-tabs-box' : '' );
			row.parentNode.insertBefore( box, row ); box.appendChild( row );
			[ -1, 1 ].forEach( function ( dir ) {
				var b = document.createElement( 'button' );
				b.type = 'button'; b.className = 'a-ctabs-more ' + ( dir < 0 ? 'is-start' : 'is-end' ); b.tabIndex = -1; b.setAttribute( 'aria-hidden', 'true' );
				b.innerHTML = icon( dir < 0 ? 'back' : 'chev', 18 );
				b.addEventListener( 'click', function () { row.scrollBy( { left: dir * Math.max( 120, row.clientWidth * 0.7 ), behavior: 'smooth' } ); } );
				box.appendChild( b );
			} );
		}
		var fit = function () {
			row.classList.remove( 'is-snug' );
			if ( row.scrollWidth > row.clientWidth + 1 ) { row.classList.add( 'is-snug' ); }
		};
		var edges = function () {
			var more = row.scrollWidth - row.clientWidth;
			var s = more > 1 && row.scrollLeft > 1, e = more > 1 && row.scrollLeft < more - 1;
			row.classList.toggle( 'is-more-start', s ); row.classList.toggle( 'is-more-end', e );
			box.classList.toggle( 'is-more-start', s ); box.classList.toggle( 'is-more-end', e );
		};
		fit();
		var on = row.querySelector( '.a-ctab[aria-pressed="true"]' );
		if ( tabEdges.keep ) { row.scrollLeft = tabEdges.keep; tabEdges.keep = 0; }
		if ( on && row.scrollWidth > row.clientWidth ) {
			var r = on.getBoundingClientRect(), rb = row.getBoundingClientRect();
			if ( r.right > rb.right || r.left < rb.left ) { row.scrollLeft += r.left - rb.left - ( rb.width - r.width ) / 2; }
		}
		edges();
		row.addEventListener( 'scroll', edges, { passive: true } );
		// A mouse wheel turned over the row slides it, until its end; then the page scrolls as usual.
		row.addEventListener( 'wheel', function ( ev ) {
			if ( ev.ctrlKey || Math.abs( ev.deltaX ) >= Math.abs( ev.deltaY ) ) { return; }
			var more = row.scrollWidth - row.clientWidth;
			if ( more <= 1 || ( ev.deltaY < 0 && row.scrollLeft <= 0 ) || ( ev.deltaY > 0 && row.scrollLeft >= more - 1 ) ) { return; }
			ev.preventDefault(); row.scrollLeft += ev.deltaMode === 1 ? ev.deltaY * 16 : ev.deltaY;
		}, { passive: false } );
		row.tabFit = function () { fit(); edges(); };
		if ( ! tabEdges.bound ) { tabEdges.bound = true; window.addEventListener( 'resize', function () { var x = $( '[data-a-tabs]' ); if ( x && x.tabFit ) { x.tabFit(); } } ); }
	}
	// Once the list of collections (with their short labels) is here, the tabs show them.
	function paintTabLabels() {
		if ( ! ar.list ) { return; }
		$$( '.a-ctabs [data-coll]' ).forEach( function ( b ) {
			if ( ! b.dataset.coll ) { return; }
			var sp = b.querySelector( '.a-ctab-l' );
			if ( sp ) { sp.innerHTML = tabLabelHtml( b.dataset.coll ); }
			b.setAttribute( 'aria-label', b.dataset.coll ); b.title = b.dataset.coll;
		} );
		var n = $( '[data-tabs-nudge]' ); if ( n ) { n.hidden = ! tabsNeedChoosing(); }
		var row = $( '[data-a-tabs]' ); if ( row ) { if ( row.tabFit ) { row.tabFit(); } else { row.dispatchEvent( new Event( 'scroll' ) ); } }
	}
	// Whether some collections don't fit as tabs, or show a name cut short without a short name of their own.
	function tabsNeedChoosing() {
		if ( ! ar.list ) { return false; }
		return ar.list.length > MAX_TABS || ar.list.slice( 0, MAX_TABS ).some( function ( c ) { return ! c.label && chars( c.name, TAB_CHARS ) !== c.name; } );
	}
	function viewYou() {
		if ( ! me.p || ! mine.loaded ) {
			root.innerHTML = '<main class="a-main" id="main">' + topRow( '<a class="a-text-btn" href="#more" aria-label="' + esc( __( 'Settings', 'stubli' ) ) + '">' + icon( 'menu', 22 ) + '</a>' ) + ( '<h1 class="sr">' + __( 'Profile', 'stubli' ) + '</h1><div class="a-feed-skel" aria-hidden="true"><span style="height:150px"></span><span style="height:220px"></span></div><p class="sr" role="status">' + __( 'Loading…', 'stubli' ) + '</p></main>' ) + bar( 'you' );
			var todo = [];
			if ( ! me.p && ! me.loading ) { todo.push( loadMe() ); }
			if ( ! mine.loaded && ! mine.loading ) { mine.loading = true; todo.push( loadMine( true ).then( function () { mine.loading = false; }, function () { mine.loading = false; mine.loaded = true; } ) ); }
			if ( todo.length ) { Promise.all( todo ).then( function () { if ( location.hash === '#you' ) { viewYou(); } } ); }
			return;
		}
		if ( me.arrangeNext ) { me.arrangeNext = false; me.edit = true; me.renaming = 0; me.editMsg = ''; if ( ! ar.list ) { send( 'GET', 'arrange', null ).then( function ( r ) { ar.list = r.collections; if ( location.hash === '#you' && me.edit ) { viewYou(); } }, function ( e ) { toast( e.message ); } ); } }
		var p = me.p, host = hostOf( B.home );
		var name = p ? ( p.name || host ) : '';
		// Drawn like your page (0.86.0, Celestine 29 Dec), in place of the calmer You of 0.75.0: your cover, photo, name, line
		// and link on one card, Edit profile and Share profile at its foot, your cards about you behind it in your colour.
		var you = p ? profCard( { name: unent( name ), pronouns: p.pronouns, avatar: p.avatar, host: host, cover: p.cover, link: p.link,
			bio: p.bio ? '<p class="a-you-bio">' + esc( unent( p.bio ) ) + '</p>' : ( '<p class="a-you-bio muted"><a href="#about">' + __( 'Add a line about you', 'stubli' ) + '</a></p>' ) }, '',
			( '<div class="a-you-btns"><a class="a-btn quiet" href="#about">' + __( 'Edit profile', 'stubli' ) + '</a><button type="button" class="a-btn quiet" data-invite-toggle aria-expanded="' ) + ( me.inviteOpen ? 'true' : 'false' ) + ( '">' + __( 'Share profile', 'stubli' ) + '</button></div>' ) ) : '';
		// Every collection, not only those among the posts loaded so far (0.45.18).
		var colls = ( mine.colls || [] ).slice();
		mine.items.forEach( function ( i ) { if ( i.coll && colls.indexOf( i.coll ) < 0 ) { colls.push( i.coll ); } } );
		// Same order as your page (Arrange); new ones at the end.
		var ord = B.collOrder || []; colls.sort( function ( a, b ) { var x = ord.indexOf( a ), y = ord.indexOf( b ); return ( x < 0 ? 999 : x ) - ( y < 0 ? 999 : y ); } );
		var allColls = colls; colls = colls.slice( 0, MAX_TABS ); // The others' posts show in All (0.45.24).
		if ( me.coll && colls.indexOf( me.coll ) < 0 ) { me.coll = ''; }
		// No All when every post is in one of your tabs, as on your page (0.86.0): it opens on the first.
		var hasAll = mine.all !== false || ! colls.length || mine.items.some( function ( i ) { return colls.indexOf( i.coll ) < 0; } );
		if ( ! hasAll && ! me.coll ) { me.coll = colls[ 0 ]; }
		root.innerHTML = '<main class="a-main a-prof" id="main">' + topRow( '<a class="a-text-btn" href="#more" aria-label="' + esc( __( 'Settings', 'stubli' ) ) + '">' + icon( 'menu', 22 ) + '</a>' ) +
			( '<h1 class="sr">' + __( 'Profile', 'stubli' ) + '</h1>' ) +
			'<div data-you-stack' + profColour( p && p.colour ) + '>' + ( p ? stackHtml( deckOf( p ), me.i, you, null ) : '<div class="a-feed-skel" aria-hidden="true"><span style="height:150px"></span></div>' ) + '</div>' +
			// Share profile holds both: a link to your page, and an invite for a friend (0.75.0).
			'<section class="a-card a-you-share" data-invite-card' + ( me.inviteOpen ? '' : ' hidden' ) + '><button type="button" class="a-btn quiet wide" data-share>' + icon( 'link', 18 ) + __( 'Share a link to your page', 'stubli' ) + '</button>' +
				( '<p class="muted">' + __( 'Send a friend a link. Once they\'ve set up their own Stubli, you follow each other automatically. Each link works once, for 30 days.', 'stubli' ) + '</p><div data-invite-out></div><button type="button" class="a-btn quiet wide" data-invite>' + __( 'Create an invite link', 'stubli' ) + '</button></section>' ) + youLatest() +
			( allColls.length && ! me.edit ? '<div class="a-notice calm a-tabs-nudge" data-tabs-nudge' + ( tabsNeedChoosing() ? '' : ' hidden' ) + '><p>' + __( 'Your page shows up to 5 collection tabs, each with a name of up to 10 characters. Choose your 5 and their short names.', 'stubli' ) + '</p><button type="button" class="a-btn quiet" data-tabs-choose>' + __( 'Choose', 'stubli' ) + '</button></div>' : '' ) +
			'<div class="a-you-tabs"><div class="a-ctabs-row" data-a-tabs><div class="a-ctabs" role="group" aria-label="' + esc( __( 'Collections', 'stubli' ) ) + '">' + ( hasAll ? [ '' ] : [] ).concat( colls ).map( function ( c ) { return '<button type="button" class="a-ctab" aria-pressed="' + ( me.coll === c ) + '" data-coll="' + esc( c ) + '"><span class="a-ctab-l">' + ( c ? tabLabelHtml( c ) : esc( __( 'All', 'stubli' ) ) ) + '</span></button>'; } ).join( '' ) + '</div>' +
				// Your places in the same row, each with its icon and name, as on your page (0.86.0).
				'<nav class="a-you-places" aria-label="' + esc( __( 'Your places', 'stubli' ) ) + '">' + placeTab( 'a', 'href="#journals"', 'book', __( 'Journal', 'stubli' ) ) + '<span class="a-ctabs-gap"></span>' +
				( p.guestbook ? placeTab( 'a', 'href="#guestbook"', 'pen', __( 'Guest book', 'stubli' ) ) : '' ) +
				placeTab( 'a', 'href="#links"', 'heart', __( 'Favourites', 'stubli' ) ) +
				( B.library ? placeTab( 'a', 'href="#library"', 'shelf', __( 'Library', 'stubli' ) ) : '' ) + '</nav></div></div>' +
			( me.edit ? tabEditHtml() : '' ) +
			'<div class="a-you-grid" data-you-grid><div data-you-line>' + youLine() + '</div>' + youGrid() + '</div>' +
			( me.sheet ? sheetHtml() : '' ) +
			'</main>' + bar( 'you' );
		bindStack( function () { return me.i; }, function ( v ) { me.i = v; } );
		bindYouLatest();
		setTimeout( abWarm, 1200 );
		tabEdges();
		bindInvite();
		var it = $( '[data-invite-toggle]' ); if ( it ) { it.addEventListener( 'click', function () { me.inviteOpen = ! me.inviteOpen; var c = $( '[data-invite-card]' ); c.hidden = ! me.inviteOpen; it.setAttribute( 'aria-expanded', me.inviteOpen ); if ( me.inviteOpen ) { var bb = $( '[data-share]' ); if ( bb ) { bb.focus(); } } } ); }
		var sh = $( '[data-share]' ); if ( sh ) { sh.addEventListener( 'click', function () {
			shareLink( name, B.home, __( 'Link to your page copied.', 'stubli' ) );
		} ); }
		bindTabEdit();
		var tc = $( '[data-tabs-choose]' ); if ( tc ) { tc.addEventListener( 'click', openTabEdit ); }
		$$( '[data-coll]' ).forEach( function ( b ) { longPress( b, function () { if ( b.dataset.coll ) { openTabEdit(); } } ); } );
		$$( '[data-coll]' ).forEach( function ( b ) { b.addEventListener( 'click', function ( e ) { if ( b.dataset.lp ) { delete b.dataset.lp; e.preventDefault(); return; } me.coll = b.dataset.coll; swap( '[data-you-grid]', '<div class="a-you-grid" data-you-grid><div data-you-line>' + youLine() + '</div>' + youGrid() + '</div>', bindYouGrid ); $$( '[data-coll]' ).forEach( function ( x ) { x.setAttribute( 'aria-pressed', x.dataset.coll === me.coll ); } ); } ); } );
		paintTabLabels();
		bindYouGrid();
	}
	// Your Latest box, from your page's own (0.86.0); on a site with its own theme, your newest post that isn't friends only.
	function youLatest() {
		var row = function ( x ) { return { href: x.kind === 'blog' ? x.url : x.kind === 'entry' ? '#journal/' + x.id : '#post/' + x.id, out: x.kind === 'blog', src: x.thumb, date: x.date, label: x.label || x.title || x.alt || '', coll: x.coll, note: x.note }; };
		var l = mine.latest || {}, first = ( l.items || [] )[ 0 ] || mine.items.filter( function ( i ) { return ! i.friends; } )[ 0 ];
		return first ? latestHtml( row( first ), ( l.week || [] ).map( row ), me.week, l.week_more && mine.all !== false ) : '';
	}
	function bindYouLatest() {
		var again = function ( sel ) { var l = $( '[data-latest]' ); if ( l ) { l.outerHTML = youLatest(); bindYouLatest(); var f = $( sel ); if ( f ) { f.focus( { preventScroll: true } ); } } };
		var wk = $( '[data-fr-week]' ); if ( wk ) { wk.addEventListener( 'click', function () { me.week = ! me.week; again( '[data-fr-week]' ); } ); }
		var wa = $( '[data-fr-week-all]' ); if ( wa ) { wa.addEventListener( 'click', function () { me.week = false; again( '[data-fr-week]' ); var t = $( '[data-coll=""]' ); if ( t ) { t.click(); t.focus(); } } ); }
	}
	function bindYouGrid() {
		$$( '[data-you-grid] a[href^="#post/"], [data-you-grid] a.a-mine-entry' ).forEach( function ( a ) {
			longPress( a, function () { openSheet( +a.getAttribute( 'href' ).split( '/' )[ 1 ], a.getAttribute( 'href' ) ); } );
			a.addEventListener( 'click', function ( e ) { if ( a.dataset.lp ) { delete a.dataset.lp; e.preventDefault(); } } );
		} );
		var m = $( '[data-mine-more]' );
		if ( m ) { m.addEventListener( 'click', function () { m.disabled = true; m.textContent = __( 'Loading…', 'stubli' ); mine.page++; loadMine( false ).then( function () { if ( location.hash === '#you' ) { viewYou(); } } ); } ); }
		var cm = $( '[data-coll-more]' );
		if ( cm ) { cm.addEventListener( 'click', function () { cm.disabled = true; cm.textContent = __( 'Loading…', 'stubli' ); loadColl( me.coll ); } ); }
	}

	// The short line of the collection you're looking at, as on your page.
	function youLine() {
		if ( ! ar.list ) { if ( ! ar.loading ) { ar.loading = true; send( 'GET', 'arrange', null ).then( function ( r ) { ar.list = r.collections; ar.loading = false; paintTabLabels(); var yl = $( '[data-you-line]' ); if ( yl && location.hash === '#you' ) { yl.innerHTML = youLine(); } }, function () { ar.loading = false; } ); } return ''; }
		if ( ! me.coll ) { return ''; }
		var name = me.coll;
		var c = ar.list.filter( function ( x ) { return x.name === name; } )[ 0 ];
		return c && c.description ? '<p class="a-you-line">' + esc( c.description ) + '</p>' : '';
	}

	/* ── Hold to edit, like on a phone's home screen ── */
	function longPress( el, fn ) {
		var t = null, x0 = 0, y0 = 0;
		var stop = function () { clearTimeout( t ); t = null; };
		el.addEventListener( 'pointerdown', function ( e ) {
			if ( e.button > 0 ) { return; }
			x0 = e.clientX; y0 = e.clientY; stop();
			t = setTimeout( function () { t = null; el.dataset.lp = '1'; if ( navigator.vibrate ) { try { navigator.vibrate( 10 ); } catch ( er ) {} } fn(); }, 480 );
		} );
		el.addEventListener( 'pointermove', function ( e ) { if ( t && ( Math.abs( e.clientX - x0 ) > 8 || Math.abs( e.clientY - y0 ) > 8 ) ) { stop(); } } );
		[ 'pointerup', 'pointercancel', 'pointerleave' ].forEach( function ( ev ) { el.addEventListener( ev, stop ); } );
		el.addEventListener( 'contextmenu', function ( e ) { e.preventDefault(); } );
	}
	// Your collections, in edit mode: drag to reorder, pencil to rename.
	function openTabEdit() {
		me.edit = true; me.renaming = 0; me.editMsg = '';
		if ( ! ar.list ) { send( 'GET', 'arrange', null ).then( function ( r ) { ar.list = r.collections; if ( location.hash === '#you' && me.edit ) { viewYou(); } }, function ( e ) { toast( e.message ); } ); }
		viewYou();
		var h = $( '[data-tabedit-title]' ); if ( h ) { h.focus(); }
	}
	// What the tab will say, under its short name while you type (0.80.1, Celestine 28 Dec: two fields called "name").
	function tabSays( words ) {
		var w = chars( words.trim(), TAB_CHARS ).trim();
		return w ? esc( _f( __( 'The tab will say “%s”.', 'stubli' ), w ) ) : '';
	}
	function tabEditHtml() {
		var list = ar.list;
		// While a form is open the message sits right above its Save: under the card it hid behind the bar on a phone (0.80.1).
		var msg = '<p class="a-help" aria-live="polite" data-te-msg>' + esc( me.editMsg || '' ) + '</p>';
		return '<section class="a-card a-tabedit" aria-labelledby="a-te-h"><div class="a-tabedit-head"><h2 id="a-te-h" tabindex="-1" data-tabedit-title>' + __( 'Your collections', 'stubli' ) + '</h2><button type="button" class="a-btn' + ( me.renaming ? ' quiet' : '' ) + '" data-tabedit-done>' + __( 'Done', 'stubli' ) + '</button></div>' +
			'<p class="muted">' + __( 'Drag to change the order of your tabs; the first one is what visitors see first. Your first 5 are your tabs; posts in the others show in All. Tap the pencil to rename one, give it a short name for its tab (up to 10 characters) or a short line.', 'stubli' ) + '</p>' +
			( ! list ? '<p class="muted" role="status">' + __( 'Loading…', 'stubli' ) + '</p>' : '<ul class="a-tabedit-list" data-te-list>' + list.map( function ( c, i ) {
				if ( me.renaming === c.id ) {
					return '<li data-id="' + c.id + '" class="is-renaming"><div class="a-te-form"><label class="a-label" for="a-te-name">' + __( 'Name', 'stubli' ) + '</label><input id="a-te-name" class="a-field" maxlength="40" value="' + esc( c.name ) + '">' +
						'<label class="a-label" for="a-te-label">' + __( 'Short name for its tab', 'stubli' ) + ' <span class="muted" style="font-weight:400">' + __( '(optional)', 'stubli' ) + '</span></label><input id="a-te-label" class="a-field" maxlength="40"' + ( i < MAX_TABS ? ' aria-describedby="a-te-says"' : '' ) + ' value="' + esc( c.label || '' ) + '">' +
						( i < MAX_TABS ? '<p class="a-help a-te-says" id="a-te-says" data-te-says>' + tabSays( c.label || c.name ) + '</p>' : '' ) +
						'<label class="a-label" for="a-te-desc">' + __( 'A short line about it', 'stubli' ) + ' <span class="muted" style="font-weight:400">' + __( '(optional)', 'stubli' ) + '</span></label><input id="a-te-desc" class="a-field" maxlength="200" placeholder="' + esc( __( 'e.g. Mostly at dawn, by the lake.', 'stubli' ) ) + '" value="' + esc( c.description || '' ) + '">' +
						msg + '<div class="a-actions"><button type="button" class="a-btn" data-te-save="' + c.id + '">' + __( 'Save', 'stubli' ) + '</button><button type="button" class="a-text-btn" data-te-cancel>' + __( 'Cancel', 'stubli' ) + '</button></div>' +
						'<p class="a-help"><a href="#arrange/' + c.id + '">' + ( c.hand ? _f( __( 'Change the order of the posts in %s', 'stubli' ), esc( c.name ) ) : _f( __( 'Pin posts, or put %s in your own order', 'stubli' ), esc( c.name ) ) ) + '</a></p></div></li>';
				}
				return '<li data-id="' + c.id + '"><span class="a-te-grip" data-te-grip aria-hidden="true">' + icon( 'grip', 18 ) + '</span><span class="a-te-name"><strong>' + esc( c.name ) + '</strong><small class="muted">' + ( i < MAX_TABS ? esc( _f( __( 'Tab: %s', 'stubli' ), chars( c.label || c.name, TAB_CHARS ) ) ) + ' · ' : '' ) + esc( c.description || ( c.count === 1 ? __( '1 post', 'stubli' ) : _f( __( '%s posts', 'stubli' ), c.count ) ) ) + '</small></span>' +
					'<button type="button" class="a-icon-btn" data-te-ren="' + c.id + '" aria-label="' + esc( _f( __( 'Edit the name and line of %s', 'stubli' ), c.name ) ) + '">' + icon( 'pen', 17 ) + '</button>' +
					'<button type="button" class="a-icon-btn" data-te-move="' + i + '" data-dir="-1"' + ( i === 0 ? ' disabled' : '' ) + ' aria-label="' + esc( _f( __( 'Move %s up', 'stubli' ), c.name ) ) + '">' + icon( 'up', 18 ) + '</button>' +
					'<button type="button" class="a-icon-btn" data-te-move="' + i + '" data-dir="1"' + ( i === list.length - 1 ? ' disabled' : '' ) + ' aria-label="' + esc( _f( __( 'Move %s down', 'stubli' ), c.name ) ) + '">' + icon( 'down', 18 ) + '</button>' +
					( i >= MAX_TABS ? '<small class="a-te-extra">' + __( 'Not a tab: its posts show in All', 'stubli' ) + '</small>' : '' ) + '</li>';
			} ).join( '' ) + '</ul>' ) +
			( me.renaming ? '' : msg ) +
			'<p class="a-help">' + __( 'Tip: hold a photo to pin it to the top of its collection, or to put the whole collection in your own order.', 'stubli' ) + '</p></section>';
	}
	function saveTabOrder( ids ) {
		var before = ar.list.map( function ( c ) { return c.id; } ).join( ',' );
		if ( ids.join( ',' ) === before ) { return; }
		ar.list = ids.map( function ( id ) { return ar.list.filter( function ( c ) { return c.id === id; } )[ 0 ]; } );
		B.collOrder = ar.list.map( function ( c ) { return c.name; } );
		me.editMsg = __( 'Saving…', 'stubli' ); viewYou();
		send( 'POST', 'arrange', { order: ids } ).then( function ( r ) { ar.list = r.collections; B.collOrder = r.collections.map( function ( c ) { return c.name; } ); me.editMsg = __( 'Saved. Your page uses this order now.', 'stubli' ); if ( location.hash === '#you' ) { viewYou(); } }, function ( e ) { me.editMsg = e.message; viewYou(); } );
	}
	function bindTabEdit() {
		var te = $( '[data-tabedit]' ); if ( te ) { te.addEventListener( 'click', function () { if ( me.edit ) { me.edit = false; viewYou(); } else { openTabEdit(); } } ); te.setAttribute( 'aria-pressed', me.edit ? 'true' : 'false' ); }
		var closeEdit = function () { me.edit = false; me.renaming = 0; viewYou(); var b = $( '[data-tabedit]' ); if ( b ) { b.focus(); } };
		// Done also saves a rename that's still open, so nothing typed is lost (0.45.20, Celestine 8 Nov).
		var done = $( '[data-tabedit-done]' ); if ( done ) { done.addEventListener( 'click', function () { var sb = $( '[data-te-save]' ); if ( sb && sb.saveThen ) { done.disabled = true; sb.saveThen( closeEdit, function () { done.disabled = false; } ); } else { closeEdit(); } } ); }
		$$( '[data-te-move]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var i = +b.dataset.teMove, j = i + ( +b.dataset.dir ), ids = ar.list.map( function ( c ) { return c.id; } ), t = ids[ i ]; ids[ i ] = ids[ j ]; ids[ j ] = t;
			saveTabOrder( ids ); var again = $( '[data-te-move="' + j + '"][data-dir="' + b.dataset.dir + '"]' ) || $( '[data-te-move="' + j + '"]' ); if ( again ) { again.focus(); }
		} ); } );
		$$( '[data-te-ren]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { me.renaming = +b.dataset.teRen; viewYou(); var f = $( '#a-te-name' ); if ( f ) { f.focus(); f.select(); } } ); } );
		var cancel = $( '[data-te-cancel]' ); if ( cancel ) { cancel.addEventListener( 'click', function () { me.renaming = 0; viewYou(); } ); }
		var sv = $( '[data-te-save]' );
		if ( sv ) {
			var go = function ( after, failed ) {
				var id = +sv.dataset.teSave, name = $( '#a-te-name' ).value.trim(), desc = $( '#a-te-desc' ).value.trim(), label = chars( $( '#a-te-label' ).value.trim(), TAB_CHARS );
				var was = ar.list.filter( function ( c ) { return c.id === id; } )[ 0 ] || {};
				if ( after && name === was.name && desc === ( was.description || '' ) && label === ( was.label || '' ) ) { after(); return; } // Nothing changed.
				// The form stays as typed when something's wrong (0.80.1): drawing it again put the old words back.
				var say = function ( t ) { me.editMsg = ''; var m = $( '[data-te-msg]' ); if ( m ) { m.textContent = t; } };
				if ( ! name ) { say( __( 'Give the collection a name.', 'stubli' ) ); $( '#a-te-name' ).focus( { preventScroll: true } ); if ( failed ) { failed(); } return; }
				say( '' ); sv.disabled = true;
				send( 'POST', 'arrange/' + id, { name: name, description: desc, label: label } ).then( function () {
					return send( 'GET', 'arrange', null );
				} ).then( function ( r ) {
					ar.list = r.collections; B.collOrder = r.collections.map( function ( c ) { return c.name; } ); B.collections = r.collections.map( function ( c ) { return c.name; } );
					me.renaming = 0; me.editMsg = __( 'Saved. Your page shows it now.', 'stubli' ); me.coll = ''; mine.loaded = false; me.p = null;
					if ( after ) { after(); } else { viewYou(); }
				}, function ( e ) { sv.disabled = false; say( e.message ); if ( failed ) { failed(); } } );
			};
			sv.saveThen = go;
			sv.addEventListener( 'click', function () { go(); } );
			var lf = $( '#a-te-label' ); lf.addEventListener( 'input', function () { var c = chars( lf.value, TAB_CHARS ); if ( c !== lf.value ) { lf.value = c; } } );
			var says = $( '[data-te-says]' );
			if ( says ) { [ lf, $( '#a-te-name' ) ].forEach( function ( f ) { f.addEventListener( 'input', function () { says.innerHTML = tabSays( lf.value.trim() || $( '#a-te-name' ).value ); } ); } ); }
			$( '#a-te-name' ).addEventListener( 'keydown', function ( e ) { if ( e.key === 'Enter' ) { e.preventDefault(); go(); } if ( e.key === 'Escape' ) { me.renaming = 0; viewYou(); } } );
		}
		// Drag by the grip, or anywhere on the row on a touch screen.
		var ul = $( '[data-te-list]' );
		if ( ul ) {
			Array.prototype.forEach.call( ul.children, function ( li ) {
				if ( li.classList.contains( 'is-renaming' ) ) { return; }
				var grip = li.querySelector( '[data-te-grip]' );
				grip.addEventListener( 'pointerdown', function ( e ) {
					e.preventDefault(); li.classList.add( 'is-drag' );
					var move = function ( ev ) {
						var sibs = Array.prototype.filter.call( ul.children, function ( x ) { return x !== li; } ), before = null;
						for ( var k = 0; k < sibs.length; k++ ) { var r = sibs[ k ].getBoundingClientRect(); if ( ev.clientY < r.top + r.height / 2 ) { before = sibs[ k ]; break; } }
						ul.insertBefore( li, before );
					};
					// Listen on the whole page: moving the row would drop a pointer capture.
					var up = function () {
						document.removeEventListener( 'pointermove', move ); document.removeEventListener( 'pointerup', up ); document.removeEventListener( 'pointercancel', up );
						li.classList.remove( 'is-drag' );
						saveTabOrder( Array.prototype.map.call( ul.children, function ( x ) { return +x.dataset.id; } ) );
					};
					document.addEventListener( 'pointermove', move );
					document.addEventListener( 'pointerup', up );
					document.addEventListener( 'pointercancel', up );
				} );
			} );
		}
		bindSheet();
	}
	// The photo sheet, on You (hold a photo) and on your own post (its ⋯).
	function bindSheet() {
		$$( '[data-sheet-close]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { closeSheet(); } ); } );
		bindSheetDrag();
		var pt = $( '[data-sheet-pin]' );
		if ( pt ) {
			pt.addEventListener( 'click', function () {
				var sh = me.sheet, on = sh.pins.indexOf( sh.id ) > -1, next = on ? sh.pins.filter( function ( x ) { return x !== sh.id; } ) : sh.pins.concat( [ sh.id ] );
				pt.disabled = true;
				send( 'POST', 'arrange/' + sh.cat, { pins: next } ).then( function () {
					me.sheet = null; ar.list = null; sheetGone( sh ); sheetRedraw();
					toast( on ? _f( __( 'Unpinned from %s.', 'stubli' ), sh.coll ) : _f( __( 'Pinned to the top of %s on your page.', 'stubli' ), sh.coll ) );
				}, function ( e ) { pt.disabled = false; me.sheet.msg = e.message; sheetRedraw(); } );
			} );
		}
		var dl = $( '[data-sheet-del]' ); if ( dl ) { dl.addEventListener( 'click', function () { me.sheet.sure = true; me.sheet.msg = ''; sheetRedraw(); } ); }
		var dy = $( '[data-sheet-del-yes]' ); if ( dy ) { dy.addEventListener( 'click', sheetDelete ); }
		if ( me.sheet ) { me.sheet.shown = true; var f = me.sheet.sure ? $( '[data-sheet] .a-btn.quiet' ) : $( '[data-sheet] button, [data-sheet] a' ); if ( f ) { f.focus(); } }
	}
	// The screen the sheet is on, drawn again where you were.
	function sheetRedraw() {
		var h = ( location.hash || '#home' ).slice( 1 ), y = window.scrollY;
		if ( h === 'you' ) { viewYou(); } else if ( /^post\/\d+$/.test( h ) ) { viewPost( +h.split( '/' )[ 1 ] ); } else { return; }
		scrTo( y );
	}
	// The sheet closes like a phone's: it slides down and the dimmed page fades back (at once under
	// reduced motion), then the photo you held gets the focus again (0.61.1).
	function closeSheet( instant ) {
		var sh = me.sheet;
		if ( ! sh || sh.closing ) { return; }
		var el = $( '[data-sheet]' ), back = $( '.a-sheet-back' );
		var done = function () {
			if ( me.sheet !== sh ) { return; }
			me.sheet = null; sheetGone( sh );
			if ( sh.kind === 'cm' ) { csGone( sh ); return; }
			sheetRedraw();
			var from = sh.from && ( /^\[data-post-more/.test( sh.from ) ? $( sh.from ) : $( '[data-you-grid] a[href="' + String( sh.from ).replace( /["\\]/g, '\\$&' ) + '"]' ) );
			if ( from ) { from.focus( { preventScroll: true } ); }
		};
		if ( instant || ! el || reducedMotion() ) { done(); return; }
		sh.closing = true;
		el.classList.remove( 'is-dragging' ); el.classList.add( 'is-closing' );
		el.style.transform = 'translate(-50%, 100%)';
		if ( back ) { back.classList.add( 'is-closing' ); back.style.opacity = '0'; }
		var t = setTimeout( done, 260 );
		el.addEventListener( 'transitionend', function ( e ) { if ( e.target === el ) { clearTimeout( t ); done(); } } );
	}
	// Drag the sheet down by its top to close it, as on a phone. Scrolling inside it still works:
	// only the top (the grabber) takes the finger. Let go past about a third, or with a flick, and it closes.
	function bindSheetDrag() {
		var grab = $( '[data-sheet-grab]' ), el = $( '[data-sheet]' ), back = $( '.a-sheet-back' );
		if ( ! grab || ! el ) { return; }
		var d = null;
		grab.addEventListener( 'pointerdown', function ( e ) {
			if ( e.button > 0 || ( me.sheet && me.sheet.closing ) ) { return; }
			d = { id: e.pointerId, y0: e.clientY, dy: 0, h: el.getBoundingClientRect().height || 1, pts: [ { y: e.clientY, t: e.timeStamp } ] };
			try { grab.setPointerCapture( e.pointerId ); } catch ( er ) {}
			el.classList.remove( 'is-settling' ); el.classList.add( 'is-dragging' );
			if ( back ) { back.classList.remove( 'is-settling' ); back.classList.add( 'is-dragging' ); }
		} );
		grab.addEventListener( 'pointermove', function ( e ) {
			if ( ! d || e.pointerId !== d.id ) { return; }
			d.dy = Math.max( 0, e.clientY - d.y0 );
			d.pts.push( { y: e.clientY, t: e.timeStamp } );
			while ( d.pts.length > 2 && e.timeStamp - d.pts[ 0 ].t > 100 ) { d.pts.shift(); }
			el.style.transform = 'translate(-50%, ' + d.dy + 'px)';
			if ( back ) { back.style.opacity = String( Math.max( 0, 1 - d.dy / d.h ) ); }
		} );
		var end = function ( e ) {
			if ( ! d || e.pointerId !== d.id ) { return; }
			var a = d.pts[ 0 ], b = d.pts[ d.pts.length - 1 ], far = d.dy > d.h * 0.35;
			// Speed over the last tenth of a second; none if the finger had stopped before letting go.
			var v = b.t > a.t && e.timeStamp - b.t < 100 ? ( b.y - a.y ) / ( b.t - a.t ) : 0;
			var cancelled = e.type === 'pointercancel';
			d = null;
			if ( ! cancelled && ( far || ( v > 0.6 && b.y > a.y ) ) ) { closeSheet(); return; }
			// Not far enough: it springs back.
			el.classList.remove( 'is-dragging' ); el.classList.add( 'is-settling' ); el.style.transform = '';
			if ( back ) { back.classList.remove( 'is-dragging' ); back.classList.add( 'is-settling' ); back.style.opacity = ''; }
		};
		grab.addEventListener( 'pointerup', end );
		grab.addEventListener( 'pointercancel', end );
	}
	// While the sheet is open, Tab stays inside it; Escape closes it.
	document.addEventListener( 'keydown', function ( e ) {
		if ( ! me.sheet ) { return; }
		var el = $( '[data-sheet]' );
		if ( ! el ) { return; }
		if ( e.key === 'Escape' ) { e.preventDefault(); closeSheet(); return; }
		if ( e.key !== 'Tab' ) { return; }
		var f = $$( 'a[href], button:not([disabled]), textarea', el ), a = document.activeElement;
		if ( ! f.length ) { return; }
		var first = f[ 0 ], last = f[ f.length - 1 ];
		if ( ! el.contains( a ) ) { e.preventDefault(); ( e.shiftKey ? last : first ).focus(); return; }
		if ( e.shiftKey && a === first ) { e.preventDefault(); last.focus(); } else if ( ! e.shiftKey && a === last ) { e.preventDefault(); first.focus(); }
	} );
	// Hold a photo: pin it to the top of its collection, or edit it.
	function openSheet( id, from, own ) {
		var item = mine.items.filter( function ( i ) { return i.id === id; } )[ 0 ] || own;
		if ( ! item ) { return; }
		// Posts without a collection (they show in All) can't be pinned.
		var coll = item.coll || '';
		me.sheet = { id: id, coll: coll, cat: 0, pins: [], loading: true, msg: '', entry: item.kind === 'entry', hand: false, from: from || '', post: !! own, at: ( location.hash || '#home' ).slice( 1 ) };
		sheetCame( me.sheet );
		sheetRedraw();
		( ar.list ? Promise.resolve( { collections: ar.list } ) : send( 'GET', 'arrange', null ) ).then( function ( r ) {
			ar.list = r.collections;
			var c = ar.list.filter( function ( x ) { return x.name === coll; } )[ 0 ];
			if ( ! c ) { me.sheet.loading = false; me.sheet.coll = ''; sheetRedraw(); return null; }
			me.sheet.cat = c.id; me.sheet.hand = !! c.hand;
			return send( 'GET', 'arrange/' + c.id, null );
		} ).then( function ( r ) { if ( r && me.sheet ) { me.sheet.pins = r.pins || []; me.sheet.max = r.max; me.sheet.loading = false; sheetRedraw(); } }, function ( e ) { if ( me.sheet ) { me.sheet.loading = false; me.sheet.msg = e.message; sheetRedraw(); } } );
	}
	function sheetHtml() {
		if ( me.sheet && me.sheet.kind === 'cm' ) { return ''; }
		var sh = me.sheet, on = sh.pins.indexOf( sh.id ) > -1;
		// Drawn again while it loads: it slides in only the first time.
		return '<div class="a-sheet-back' + ( sh.shown ? ' is-shown' : '' ) + '" data-sheet-close aria-hidden="true"></div><div class="a-sheet' + ( sh.shown ? ' is-shown' : '' ) + '" role="dialog" aria-modal="true" aria-label="' + esc( sh.entry ? __( 'Entry options', 'stubli' ) : __( 'Photo options', 'stubli' ) ) + '" data-sheet>' +
			'<div class="a-sheet-grab" data-sheet-grab aria-hidden="true"></div>' + ( sh.sure ? sheetSure( sh ) :
			( sh.coll ? ( sh.loading ? '<p class="muted" role="status">' + __( 'Loading…', 'stubli' ) + '</p>' : sh.hand ? '<a class="a-sheet-b" href="#arrange/' + sh.cat + '">' + icon( 'grip', 18 ) + _f( __( 'Move it in %s', 'stubli' ), esc( sh.coll ) ) + '</a>' : '<button type="button" class="a-sheet-b" data-sheet-pin>' + icon( 'pin', 18 ) + ( on ? _f( __( 'Unpin from %s', 'stubli' ), esc( sh.coll ) ) : _f( __( 'Pin to the top of %s', 'stubli' ), esc( sh.coll ) ) ) + '</button>' ) : '<p class="muted">' + __( 'Put this post in a collection to pin it.', 'stubli' ) + '</p>' ) +
			( sh.coll && ! sh.loading && ! sh.hand && sh.cat ? '<a class="a-sheet-b" href="#arrange/' + sh.cat + '">' + icon( 'grip', 18 ) + _f( __( 'Put %s in your own order', 'stubli' ), esc( sh.coll ) ) + '</a>' : '' ) +
			( sh.msg ? '<p class="a-help" role="alert">' + esc( sh.msg ) + '</p>' : '' ) +
			( sh.entry ? '<a class="a-sheet-b" href="#journal/' + sh.id + '">' + icon( 'pen', 18 ) + __( 'Edit entry', 'stubli' ) + '</a>' : '<a class="a-sheet-b" href="#edit/' + sh.id + '">' + icon( 'pen', 18 ) + __( 'Edit post', 'stubli' ) + '</a>' ) +
			( sh.post ? '<a class="a-sheet-b" href="#comments/' + sh.id + '">' + icon( 'bubble', 18 ) + __( 'Comments', 'stubli' ) + '</a>' : '' ) +
			'<button type="button" class="a-sheet-b a-danger-text" data-sheet-del>' + icon( 'trash', 18 ) + __( 'Delete', 'stubli' ) + '</button>' +
			'<button type="button" class="a-sheet-b a-sheet-cancel" data-sheet-close>' + __( 'Cancel', 'stubli' ) + '</button>' ) + '</div>';
	}
	// Delete, in the sheet (0.84.0): the same question as in Edit post, and the same Undo after.
	function sheetSure( sh ) {
		return '<div class="a-sheet-ask"><h2>' + ( sh.entry ? __( 'Delete this entry?', 'stubli' ) : __( 'Delete this post?', 'stubli' ) ) + '</h2><p class="muted">' + ( sh.entry ? __( 'It leaves your Journal tab. You can undo right after.', 'stubli' ) : __( 'It leaves your page, and your followers\' feeds the next time they check. You can undo right after.', 'stubli' ) ) + '</p></div>' +
			( sh.msg ? '<p class="a-help" role="alert">' + esc( sh.msg ) + '</p>' : '' ) +
			'<button type="button" class="a-btn a-danger wide" data-sheet-del-yes' + ( sh.deleting ? ' disabled' : '' ) + '>' + ( sh.deleting ? __( 'Deleting…', 'stubli' ) : sh.entry ? __( 'Delete entry', 'stubli' ) : __( 'Delete post', 'stubli' ) ) + '</button>' +
			'<button type="button" class="a-btn quiet wide" data-sheet-close>' + __( 'Keep it', 'stubli' ) + '</button>';
	}
	function sheetDelete() {
		var sh = me.sheet;
		if ( ! sh || sh.deleting ) { return; }
		sh.deleting = true; sh.msg = ''; sheetRedraw();
		send( 'DELETE', ( sh.entry ? 'journal/' : 'mine/' ) + sh.id, null ).then( function () {
			var open = me.sheet === sh, away = function () { navExit( /^(edit|post)\/\d+$/, '#you' ); };
			if ( open ) { me.sheet = null; }
			ar.list = null; feed.loaded = false; mine.by = {};
			mine.items = mine.items.filter( function ( i ) { return +i.id !== +sh.id; } );
			if ( sh.entry ) { store.del( 'stubli-jedit-' + sh.id ); jlReset(); mine.loaded = true; }
			if ( location.hash === '#post/' + op.id ) {
				// The sheet's own step in history goes first, then the post's screen.
				op.id = 0; mine.loaded = false;
				if ( open && sh.hist ) { window.addEventListener( 'popstate', away, { once: true } ); sheetGone( sh ); } else { away(); }
			} else {
				if ( open ) { sheetGone( sh ); }
				if ( location.hash === '#you' ) { sheetRedraw(); }
				mineFill();
			}
			toast( sh.entry ? __( 'Entry deleted.', 'stubli' ) : __( 'Post deleted.', 'stubli' ), function () { undelete( sh.id, sh.entry ); } );
		}, function ( e ) {
			sh.deleting = false; sh.msg = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' );
			if ( me.sheet === sh ) { sheetRedraw(); } else { toast( sh.msg ); }
		} );
	}
	function undelete( id, entry ) {
		send( 'POST', ( entry ? 'journal/' : 'mine/' ) + id + '/restore', {} ).then( function () {
			if ( entry ) { jlReset(); }
			mine.loaded = false; if ( location.hash === '#you' ) { viewYou(); }
			toast( entry ? __( 'It\'s back in your journal.', 'stubli' ) : __( 'It\'s back on your page.', 'stubli' ) );
		}, function ( e ) { toast( e.message ); } );
	}
	// A post left the grid: the post that moved up into the last page loaded is fetched, so none is skipped by Show more.
	function mineFill() {
		send( 'GET', 'mine?page=' + mine.page, null ).then( function ( r ) {
			var have = {}; mine.items.forEach( function ( i ) { have[ i.id ] = 1; } );
			mine.items = mine.items.concat( r.items.filter( function ( i ) { return ! have[ i.id ]; } ) );
			mine.more = r.more; mine.total = r.total; if ( r.pins ) { mine.pins = r.pins; } if ( r.orders ) { mine.orders = r.orders; } if ( r.colls ) { mine.colls = r.colls; } if ( r.latest ) { mine.latest = r.latest; mine.all = r.all; }
			if ( location.hash === '#you' && ! me.sheet && ! me.edit ) { sheetRedraw(); }
		}, function () {} );
	}

	/* ── Arrange your page: tab order, and pins inside each collection ── */
	var ar = { list: null, msg: '' };
	function arrangeHead( back, title, right ) {
		return '<header class="a-head"><a class="a-text-btn" href="' + back + '" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + '</a><h1>' + esc( title ) + '</h1>' + ( right || '<span></span>' ) + '</header>';
	}
	function viewArrange() {
		if ( ! ar.list ) {
			root.innerHTML = arrangeHead( '#you', __( 'Arrange your page', 'stubli' ) ) + '<main class="a-main" id="main"><div class="a-feed-skel" aria-hidden="true"><span style="height:220px"></span></div></main>';
			send( 'GET', 'arrange', null ).then( function ( r ) { ar.list = r.collections; if ( location.hash === '#arrange' ) { viewArrange(); } }, function ( e ) { toast( e.message ); } );
			return;
		}
		var n = ar.list.length;
		root.innerHTML = arrangeHead( '#you', __( 'Arrange your page', 'stubli' ) ) + '<main class="a-main" id="main">' +
			'<section class="a-card"><h2>' + __( 'Tab order', 'stubli' ) + '</h2><p class="muted">' + __( 'The first tab is the one people see when they open your page.', 'stubli' ) + '</p>' +
			( n ? '<ol class="a-arr">' + ar.list.map( function ( c, i ) {
				return '<li><span class="a-arr-n" aria-hidden="true">' + ( i + 1 ) + '</span><span class="a-arr-name"><strong>' + esc( c.name ) + '</strong><small class="muted">' + ( c.count === 1 ? __( '1 post', 'stubli' ) : _f( __( '%s posts', 'stubli' ), c.count ) ) + ( c.hand ? ' · ' + __( 'arranged by hand', 'stubli' ) : c.pins ? ' · ' + ( c.pins === 1 ? __( '1 pinned', 'stubli' ) : _f( __( '%s pinned', 'stubli' ), c.pins ) ) : '' ) + '</small></span>' +
					'<a class="a-btn quiet a-arr-pin" href="#arrange/' + c.id + '" aria-label="' + esc( _f( __( 'Edit %s', 'stubli' ), c.name ) ) + '">' + icon( 'pen', 16 ) + __( 'Edit', 'stubli' ) + '</a>' +
					'<button type="button" class="a-icon-btn" data-arr-move="' + i + '" data-dir="-1"' + ( i === 0 ? ' disabled' : '' ) + ' aria-label="' + esc( _f( __( 'Move %s up', 'stubli' ), c.name ) ) + '">' + icon( 'up', 20 ) + '</button>' +
					'<button type="button" class="a-icon-btn" data-arr-move="' + i + '" data-dir="1"' + ( i === n - 1 ? ' disabled' : '' ) + ' aria-label="' + esc( _f( __( 'Move %s down', 'stubli' ), c.name ) ) + '">' + icon( 'down', 20 ) + '</button></li>';
			} ).join( '' ) + '</ol>' : '<p class="muted">' + __( 'Your collections appear here once you\'ve posted.', 'stubli' ) + '</p>' ) +
			'<p class="a-help" aria-live="polite" data-arr-msg>' + esc( ar.msg ) + '</p></section>' +
			'<p class="a-help">' + __( 'Only your own page changes. Your followers still see your posts newest first in their Home.', 'stubli' ) + '</p>' +
			'</main>';
		$$( '[data-arr-move]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				var i = +b.getAttribute( 'data-arr-move' ), j = i + ( +b.getAttribute( 'data-dir' ) );
				if ( j < 0 || j >= ar.list.length ) { return; }
				var t = ar.list[ i ]; ar.list[ i ] = ar.list[ j ]; ar.list[ j ] = t;
				ar.msg = __( 'Saving…', 'stubli' ); viewArrange();
				var again = $( '[data-arr-move="' + j + '"][data-dir="' + b.getAttribute( 'data-dir' ) + '"]' ) || $( '[data-arr-move="' + j + '"]' ); if ( again ) { again.focus(); }
				send( 'POST', 'arrange', { order: ar.list.map( function ( c ) { return c.id; } ) } ).then( function ( r ) { ar.list = r.collections; B.collOrder = r.collections.map( function ( c ) { return c.name; } ); ar.msg = __( 'Saved. Your page shows the new order.', 'stubli' ); var m = $( '[data-arr-msg]' ); if ( m ) { m.textContent = ar.msg; } me.p = null; }, function ( e ) { ar.msg = e.message; var m = $( '[data-arr-msg]' ); if ( m ) { m.textContent = e.message; } } );
			} );
		} );
	}
	var pn = null;
	function viewPins( cat ) {
		var c = ( ar.list || [] ).filter( function ( x ) { return x.id === cat; } )[ 0 ], title = c ? c.name : __( 'Pin posts', 'stubli' );
		if ( ! pn || pn.cat !== cat ) {
			pn = { cat: cat, posts: null, pins: [], max: 3, msg: '', hand: false, sel: 0 };
			root.innerHTML = arrangeHead( '#arrange', title ) + '<main class="a-main" id="main"><div class="a-feed-skel" aria-hidden="true"><span style="height:260px"></span></div></main>';
			send( 'GET', 'arrange/' + cat, null ).then( function ( r ) { pn.posts = r.posts; pn.pins = r.pins; pn.max = r.max; pn.hand = !! r.hand; pn.name = r.name || ''; pn.desc = r.description || ''; if ( location.hash === '#arrange/' + cat ) { viewPins( cat ); } }, function ( e ) { toast( e.message ); } );
			return;
		}
		if ( ! pn.posts ) { return; }
		root.innerHTML = arrangeHead( '#arrange', pn.name || title ) + '<main class="a-main" id="main">' +
			'<section class="a-card"><h2>' + __( 'Name and words', 'stubli' ) + '</h2>' +
			'<label class="a-label" for="a-cn">' + __( 'Name', 'stubli' ) + '</label><input id="a-cn" class="a-field" maxlength="40" value="' + esc( pn.name ) + '">' +
			'<label class="a-label" for="a-cd">' + __( 'A line under the tab', 'stubli' ) + ' <span class="muted" style="font-weight:400">' + __( '(optional)', 'stubli' ) + '</span></label><input id="a-cd" class="a-field" maxlength="200" placeholder="' + esc( __( 'e.g. Mostly at dawn, by the lake.', 'stubli' ) ) + '" value="' + esc( pn.desc ) + '">' +
			'<div class="a-actions" style="margin-top:14px"><button type="button" class="a-btn" data-cn-save>' + __( 'Save', 'stubli' ) + '</button></div><p class="a-help" aria-live="polite" data-cn-msg>' + esc( pn.nameMsg || '' ) + '</p></section>' +
			'<h2 class="a-label" id="a-ord-h">' + __( 'Order', 'stubli' ) + '</h2>' +
			'<div class="a-chips" role="radiogroup" aria-labelledby="a-ord-h">' + [ [ '', __( 'Newest first', 'stubli' ) ], [ '1', __( 'By hand', 'stubli' ) ] ].map( function ( o ) { var on = pn.hand === !! o[ 0 ]; return '<button type="button" class="a-chip" role="radio" aria-checked="' + on + '" data-ord="' + o[ 0 ] + '">' + ( on ? icon( 'check', 16 ) : '' ) + esc( o[ 1 ] ) + '</button>'; } ).join( '' ) + '</div>' +
			( pn.hand ? handHtml() :
			'<h2 class="a-label">' + __( 'Pin to the top', 'stubli' ) + '</h2>' +
			'<p class="muted" style="margin:4px 0 12px">' + _f( __( 'Tap up to %s posts to pin them to the top of this collection, in the order you tap them. Tap again to unpin. Everything else stays newest first.', 'stubli' ), pn.max ) + '</p>' +
			'<ul class="a-pins" role="list">' + pn.posts.map( function ( p ) {
				var at = pn.pins.indexOf( p.id );
				return '<li><button type="button" class="a-pin-tile' + ( at > -1 ? ' is-pinned' : '' ) + '" data-pin="' + p.id + '" aria-pressed="' + ( at > -1 ) + '" aria-label="' + esc( ( p.title || __( 'Photo post', 'stubli' ) ) + ( at > -1 ? ', ' + _f( __( 'pinned %s', 'stubli' ), at + 1 ) : '' ) ) + '">' +
					( p.thumb ? '<img src="' + esc( p.thumb ) + '" alt="" loading="lazy">' : '<span class="a-mine-paper" aria-hidden="true"><b>' + esc( p.title || '' ) + '</b></span>' ) + ( at > -1 ? '<span class="a-pin-n" aria-hidden="true">' + icon( 'pin', 12 ) + ( at + 1 ) + '</span>' : '' ) + '</button></li>';
			} ).join( '' ) + '</ul>' ) +
			'<p class="a-help" aria-live="polite" data-pin-msg>' + esc( pn.msg ) + '</p></main>';
		$( '#a-cn' ).addEventListener( 'input', function ( e ) { pn.name = e.target.value; } );
		$( '#a-cd' ).addEventListener( 'input', function ( e ) { pn.desc = e.target.value; } );
		$( '[data-cn-save]' ).addEventListener( 'click', function ( e ) {
			var btn = e.currentTarget, m = $( '[data-cn-msg]' );
			if ( ! pn.name.trim() ) { m.textContent = __( 'Give the collection a name.', 'stubli' ); return; }
			btn.disabled = true; m.textContent = __( 'Saving…', 'stubli' );
			send( 'POST', 'arrange/' + cat, { name: pn.name, description: pn.desc } ).then( function ( r ) { pn.name = r.name; pn.desc = r.description; pn.nameMsg = __( 'Saved. Your page shows the new name.', 'stubli' ); ar.list = null; B.collOrder = null; mine.loaded = false; me.p = null; viewPins( cat ); },
				function ( err ) { btn.disabled = false; m.textContent = err.message; } );
		} );
		$$( '[data-pin]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				var id = +b.getAttribute( 'data-pin' ), at = pn.pins.indexOf( id ), next = pn.pins.slice();
				if ( at > -1 ) { next.splice( at, 1 ); } else if ( next.length >= pn.max ) { pn.msg = _f( __( 'That\'s %s pinned already. Tap one to unpin it first.', 'stubli' ), pn.max ); $( '[data-pin-msg]' ).textContent = pn.msg; return; } else { next.push( id ); }
				pn.pins = next; pn.msg = __( 'Saving…', 'stubli' ); viewPins( cat );
				var f = $( '[data-pin="' + id + '"]' ); if ( f ) { f.focus(); }
				send( 'POST', 'arrange/' + cat, { pins: next } ).then( function ( r ) { pn.pins = r.pins; pn.msg = next.length ? __( 'Saved. Pinned posts lead this collection on your page.', 'stubli' ) : __( 'Saved. Nothing pinned here now.', 'stubli' ); var m = $( '[data-pin-msg]' ); if ( m ) { m.textContent = pn.msg; } ar.list = null; me.p = null; }, function ( e ) { var m = $( '[data-pin-msg]' ); if ( m ) { m.textContent = e.message; } } );
			} );
		} );		$$( '[data-ord]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var on = !! b.dataset.ord; if ( on === pn.hand ) { return; }
			pn.msg = __( 'Saving…', 'stubli' ); pn.hand = on; pn.sel = 0; viewPins( cat );
			send( 'POST', 'arrange/' + cat, { hand: on } ).then( function ( r ) { pn.posts = r.posts; pn.pins = r.pins; pn.hand = !! r.hand; pn.msg = on ? __( 'Now drag the tiles into the order you like. New posts appear first.', 'stubli' ) : __( 'Saved. This collection is newest first again, with your pins on top.', 'stubli' ); ar.list = null; mine.loaded = false; me.p = null; viewPins( cat ); var f = $( '[data-ord="' + ( on ? '1' : '' ) + '"]' ); if ( f ) { f.focus(); } }, function ( e ) { pn.hand = ! on; pn.msg = e.message; viewPins( cat ); } );
		} ); } );
		if ( pn.hand ) { bindHand( cat ); }
	}
	// Arrange by hand: the collection's tiles as on the page. Drag one (hold, then move), or tap it and use the buttons.
	function handHtml() {
		var n = pn.posts.length, at = -1;
		pn.posts.forEach( function ( p, i ) { if ( p.id === pn.sel ) { at = i; } } );
		var tools = at < 0 ? '' : '<div class="a-hand-tools" role="group" aria-label="' + esc( _f( __( 'Move %s', 'stubli' ), pn.posts[ at ].title || __( 'this post', 'stubli' ) ) ) + '">' +
			[ [ 'first', __( 'To the start', 'stubli' ), at === 0 ], [ 'up', __( 'Earlier', 'stubli' ), at === 0 ], [ 'down', __( 'Later', 'stubli' ), at === n - 1 ], [ 'last', __( 'To the end', 'stubli' ), at === n - 1 ] ].map( function ( t ) { return '<button type="button" class="a-btn quiet" data-hand-mv="' + t[ 0 ] + '"' + ( t[ 2 ] ? ' disabled' : '' ) + '>' + esc( t[ 1 ] ) + '</button>'; } ).join( '' ) +
			'<button type="button" class="a-text-btn" data-hand-done>' + __( 'Done', 'stubli' ) + '</button></div>';
		return '<p class="muted" style="margin:4px 0 12px">' + __( 'Hold a tile and drag it to its new place. Or tap a tile, then move it with the buttons. Your page shows this order; new posts appear first, and the dates stay as they are.', 'stubli' ) + '</p>' + tools +
			'<ul class="a-pins a-hand' + ( pn.shape && pn.shape !== 'portrait' ? ' is-' + pn.shape : '' ) + '" role="list" data-hand>' + pn.posts.map( function ( p, i ) {
				var on = p.id === pn.sel;
				return '<li data-id="' + p.id + '"><button type="button" class="a-pin-tile' + ( on ? ' is-sel' : '' ) + '" data-hand-pick="' + p.id + '" aria-pressed="' + on + '" aria-label="' + esc( _f( __( '%1$s, %2$s of %3$s', 'stubli' ), p.title || __( 'Photo post', 'stubli' ), i + 1, n ) ) + '">' +
					( p.thumb ? '<img src="' + esc( p.thumb ) + '" alt="" loading="lazy" draggable="false">' : '<span class="a-mine-paper" aria-hidden="true"><b>' + esc( p.title || '' ) + '</b></span>' ) + '<span class="a-hand-n" aria-hidden="true">' + ( i + 1 ) + '</span></button></li>';
			} ).join( '' ) + '</ul>';
	}
	function saveHand( cat, ids ) {
		pn.posts = ids.map( function ( id ) { return pn.posts.filter( function ( p ) { return p.id === id; } )[ 0 ]; } );
		pn.msg = __( 'Saving…', 'stubli' );
		var m = $( '[data-pin-msg]' ); if ( m ) { m.textContent = pn.msg; }
		var mine0 = ++pn.saveN;
		send( 'POST', 'arrange/' + cat, { hand: true, order: ids } ).then( function () { if ( mine0 !== pn.saveN ) { return; } pn.msg = __( 'Saved. Your page shows this order.', 'stubli' ); var mm = $( '[data-pin-msg]' ); if ( mm ) { mm.textContent = pn.msg; } mine.loaded = false; me.p = null; }, function ( e ) { var mm = $( '[data-pin-msg]' ); if ( mm ) { mm.textContent = e.message; } } );
	}
	function bindHand( cat ) {
		pn.saveN = pn.saveN || 0;
		var ul = $( '[data-hand]' ); if ( ! ul ) { return; }
		var ids = function () { return Array.prototype.map.call( ul.children, function ( x ) { return +x.dataset.id; } ); };
		$$( '[data-hand-pick]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { if ( b.dataset.dragged ) { delete b.dataset.dragged; return; } var id = +b.dataset.handPick; pn.sel = pn.sel === id ? 0 : id; viewPins( cat ); var f = $( '[data-hand-pick="' + id + '"]' ); if ( f ) { f.focus(); } } ); } );
		var dn = $( '[data-hand-done]' ); if ( dn ) { dn.addEventListener( 'click', function () { var id = pn.sel; pn.sel = 0; viewPins( cat ); var f = $( '[data-hand-pick="' + id + '"]' ); if ( f ) { f.focus(); } } ); }
		$$( '[data-hand-mv]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var list = ids(), i = list.indexOf( pn.sel ), to = { first: 0, up: i - 1, down: i + 1, last: list.length - 1 }[ b.dataset.handMv ];
			if ( i < 0 || to < 0 || to >= list.length || to === i ) { return; }
			list.splice( i, 1 ); list.splice( to, 0, pn.sel );
			saveHand( cat, list ); viewPins( cat );
			var f = $( '[data-hand-mv="' + b.dataset.handMv + '"]:not([disabled])' ) || $( '[data-hand-pick="' + pn.sel + '"]' ); if ( f ) { f.focus(); }
		} ); } );
		// Hold, then drag: a quick swipe still scrolls the page.
		Array.prototype.forEach.call( ul.children, function ( li ) {
			var btn = li.firstChild, timer = null, x0 = 0, y0 = 0, dragging = false;
			var noScroll = function ( e ) { if ( dragging ) { e.preventDefault(); } };
			var move = function ( ev ) {
				if ( ! dragging ) { if ( Math.abs( ev.clientX - x0 ) > 8 || Math.abs( ev.clientY - y0 ) > 8 ) { clearTimeout( timer ); } return; }
				ev.preventDefault();
				if ( ev.clientY < 70 ) { window.scrollBy( 0, -12 ); } else if ( ev.clientY > window.innerHeight - 90 ) { window.scrollBy( 0, 12 ); }
				var sibs = Array.prototype.filter.call( ul.children, function ( x ) { return x !== li; } ), before = null;
				for ( var k = 0; k < sibs.length; k++ ) {
					var r = sibs[ k ].getBoundingClientRect();
					if ( ev.clientY < r.top || ( ev.clientY <= r.bottom && ev.clientX < r.left + r.width / 2 ) ) { before = sibs[ k ]; break; }
				}
				if ( li.nextSibling !== before ) { ul.insertBefore( li, before ); }
			};
			var up = function () {
				clearTimeout( timer );
				document.removeEventListener( 'pointermove', move ); document.removeEventListener( 'pointerup', up ); document.removeEventListener( 'pointercancel', up ); document.removeEventListener( 'touchmove', noScroll );
				if ( ! dragging ) { return; }
				dragging = false; li.classList.remove( 'is-drag' ); btn.dataset.dragged = '1'; setTimeout( function () { delete btn.dataset.dragged; }, 400 );
				var now = ids(); if ( now.join( ',' ) !== pn.posts.map( function ( p ) { return p.id; } ).join( ',' ) ) { saveHand( cat, now ); viewPins( cat ); }
			};
			btn.addEventListener( 'contextmenu', function ( e ) { e.preventDefault(); } );
			btn.addEventListener( 'pointerdown', function ( e ) {
				if ( e.button > 0 ) { return; }
				x0 = e.clientX; y0 = e.clientY;
				timer = setTimeout( function () { dragging = true; li.classList.add( 'is-drag' ); if ( navigator.vibrate ) { try { navigator.vibrate( 10 ); } catch ( er ) {} } }, e.pointerType === 'mouse' ? 120 : 280 );
				document.addEventListener( 'pointermove', move ); document.addEventListener( 'pointerup', up ); document.addEventListener( 'pointercancel', up );
				document.addEventListener( 'touchmove', noScroll, { passive: false } );
			} );
		} );
	}

	/* ── Edit profile: your line and your prompt cards ── */
	var ab = null, abPre = null;
	// Edit page's answers, asked together; also a moment after You opens (0.78.0), so Edit page draws at once.
	function abFetch() { return Promise.all( [ send( 'GET', 'prompts', null ), me.p ? Promise.resolve( me.p ) : send( 'GET', 'profile', null ), send( 'GET', 'setup', null ), send( 'GET', 'skills', null ) ] ); }
	function abWarm() {
		if ( ab || abPre || document.hidden || ! /^#you/.test( location.hash ) ) { return; }
		abPre = abFetch(); abPre.catch( function () { abPre = null; } );
	}
	function viewAbout() {
		if ( ! ab ) {
			ab = { loaded: false, cards: [], choices: [], max: 3, maxA: 150, bio: '', picking: null, own: '', busy: false, error: '' };
			root.innerHTML = ( '<header class="a-head"><a class="a-text-btn" href="#you">' + __( 'Close', 'stubli' ) + '</a><h1>' + __( 'Edit profile', 'stubli' ) + '</h1><span></span></header><main class="a-compose" id="main"><div class="a-feed-skel" aria-hidden="true"><span style="height:200px"></span></div></main>' );
			var pre = abPre; abPre = null;
			( pre || abFetch() ).then( function ( r ) {
				ab.cards = ( r[ 0 ].prompts || [] ).slice(); ab.choices = r[ 0 ].choices || []; ab.max = r[ 0 ].max || 3; ab.maxA = r[ 0 ].max_answer || 150;
				ab.skD = r[ 3 ] || {}; ab.sk = ( ab.skD.skills || [] ).join( '\n' ) || null; // null: no card.
				ab.skA = String( ab.skD.area || '' );
				me.p = me.p || r[ 1 ]; ab.bio = String( r[ 1 ].bio || '' ); ab.d = r[ 2 ]; ab.link = String( r[ 2 ].link || '' ); ab.linkLabel = String( r[ 2 ].linkLabel || '' ); ab.name = String( r[ 2 ].name || '' ); ab.pronouns = String( r[ 2 ].pronouns || '' ); ab.loaded = true;
				if ( location.hash === '#about' ) { renderAbout(); }
			}, function ( e ) { ab = null; root.innerHTML = ( '<header class="a-head"><a class="a-text-btn" href="#you">' + __( 'Close', 'stubli' ) + '</a><h1>' + __( 'Edit profile', 'stubli' ) + '</h1><span></span></header><main class="a-compose" id="main"><div class="a-notice" role="alert"><p>' ) + esc( e.message ) + ( '</p><a class="a-btn quiet" href="#you">' + __( 'Back', 'stubli' ) + '</a></div></main>' ); } );
			return;
		}
		if ( ab.loaded ) { renderAbout(); }
	}
	function renderAbout() {
		var used = ab.cards.map( function ( c ) { return c.q; } );
		var room = ab.cards.length < ab.max, skLines = function () { return String( ab.sk || '' ).split( '\n' ).map( function ( x ) { return x.trim(); } ).filter( Boolean ); };
		// Skills that were in your Library and aren't on the card: the card is public, so you choose (0.89.0).
		var skKept = ( ab.skD.kept || [] ).filter( function ( x ) { return skLines().indexOf( x ) < 0; } );
		var picker = function ( slot ) {
			var help = slot === 'new' && ab.sk === null ? '<button type="button" class="a-chip" data-pick-skills>' + __( 'I can help with…', 'stubli' ) + '</button>' : '', stop = '<button type="button" class="a-text-btn" data-pick-cancel>' + __( 'Cancel', 'stubli' ) + '</button>';
			if ( slot === 'new' && ! room ) { return '<div class="a-picker">' + help + '</div>' + stop; }
			return '<div class="a-picker" role="group" aria-label="' + esc( __( 'Choose a prompt', 'stubli' ) ) + '">' + help + ab.choices.filter( function ( q ) { return used.indexOf( q ) < 0; } ).map( function ( q ) { return '<button type="button" class="a-chip" data-pick-q="' + esc( q ) + '" data-slot="' + slot + '">' + esc( q ) + '</button>'; } ).join( '' ) +
				( '</div><div class="a-inline"><label class="sr" for="a-own-q">' + __( 'Your own prompt', 'stubli' ) + '</label><input id="a-own-q" class="a-field" maxlength="80" placeholder="' + esc( __( 'Or write your own…', 'stubli' ) ) + '" value="' ) + esc( ab.own ) + '"><button type="button" class="a-btn quiet" data-own-q data-slot="' + slot + ( '">' + __( 'Use', 'stubli' ) + '</button></div>' ) +
				stop;
		};
		root.innerHTML = ( '<header class="a-head"><a class="a-text-btn" href="#you">' + __( 'Close', 'stubli' ) + '</a><h1>' + __( 'Edit profile', 'stubli' ) + '</h1><button type="button" class="a-btn" data-ab-save' ) + ( ab.busy ? ' disabled' : '' ) + '>' + ( ab.busy ? __( 'Saving…', 'stubli' ) : __( 'Save', 'stubli' ) ) + '</button></header>' +
			'<main class="a-compose" id="main">' + ( ab.error ? '<div class="a-notice" role="alert"><p>' + esc( ab.error ) + '</p></div>' : '' ) +
			( ab.d ? '<h2 class="a-label">' + __( 'Cover photo', 'stubli' ) + ' <span class="muted" style="font-weight:400">' + __( '(optional)', 'stubli' ) + '</span></h2>' +
				( ab.cc ? coverEditor() : '<div class="a-cover' + ( ab.d.cover ? '' : ' is-empty' ) + '">' + ( ab.d.cover ? '<img src="' + esc( ab.d.cover ) + '" alt="' + esc( __( 'Your cover photo', 'stubli' ) ) + '">' : '<span>' + icon( 'photo', 22 ) + '</span>' ) + '</div>' ) +
				'<div class="a-actions"' + ( ab.cc ? ' hidden' : '' ) + '><label class="a-btn quiet" for="a-ab-cover">' + icon( 'photo', 18 ) + ( ab.d.cover ? __( 'Change cover', 'stubli' ) : __( 'Choose a cover photo', 'stubli' ) ) + '</label><input id="a-ab-cover" class="a-file" type="file" accept="image/jpeg,image/png,image/webp,image/heic">' +
				( ab.d.cover ? '<button type="button" class="a-text-btn" data-ab-cover-off>' + __( 'Remove', 'stubli' ) + '</button>' : '' ) + '</div>' +
				( ab.d.coverSeen ? '<p class="a-help"><a href="' + esc( B.home + ( B.home.indexOf( '?' ) > -1 ? '&' : '?' ) + 'fresh=' + ab.d.coverSeen ) + '">' + __( 'See it on your page', 'stubli' ) + '</a></p>' : '' ) + '<p class="a-help" aria-live="polite" data-ab-cover-msg' + ( ab.cc ? ' hidden' : '' ) + '>' + esc( ab.d.coverMsg || __( 'A wide landscape photo works best, at least 1500 × 500 pixels. JPEG, PNG or WebP. You choose which part shows, and location details are removed.', 'stubli' ) ) + '</p>' : '' ) +
			( ab.d ? '<h2 class="a-label">' + __( 'Profile photo', 'stubli' ) + '</h2><div class="a-su-photo" style="margin-top:4px"><label class="a-su-av" for="a-ab-file">' + ( ab.d.avatar ? '<img src="' + esc( ab.d.avatar ) + '" alt="' + ( ab.d.photo ? __( 'Your photo', 'stubli' ) : __( 'Your smiley', 'stubli' ) ) + '">' : '' ) + '</label>' +
				'<div><label class="a-btn quiet" for="a-ab-file">' + icon( 'photo', 18 ) + ( ab.d.photo ? __( 'Change photo', 'stubli' ) : __( 'Add a photo', 'stubli' ) ) + '</label><input id="a-ab-file" class="a-file" type="file" accept="image/*"><p class="a-help" aria-live="polite" data-ab-photo-msg>' + esc( ab.d.photoMsg || ( ab.d.photo ? __( 'A face, a place, anything that feels like you.', 'stubli' ) : __( 'Or keep your smiley, and make it yours below.', 'stubli' ) ) ) + '</p></div></div>' + smileyPicker( ab.d ) : '' ) +
			( '<label class="a-label" for="a-ab-name">' + __( 'Your name', 'stubli' ) + '</label><input id="a-ab-name" class="a-field" type="text" maxlength="60" autocomplete="name" value="' ) + esc( ab.name ) + '">' +
			( '<label class="a-label" for="a-ab-bio">' + __( 'One line about you', 'stubli' ) + '</label><textarea id="a-ab-bio" class="a-field a-grow" rows="2" maxlength="160">' ) + esc( ab.bio ) + '</textarea><p class="a-count" data-ab-bio-n>' + ab.bio.length + ' / 160</p>' +
			// Link in bio (0.58.0, Celestine 24 Nov): one link under the bio, like Instagram.
			'<label class="a-label" for="a-ab-link">' + __( 'Link in bio', 'stubli' ) + ' <span class="muted" style="font-weight:400">' + __( '(optional)', 'stubli' ) + '</span></label><input id="a-ab-link" class="a-field" type="url" inputmode="url" autocapitalize="none" spellcheck="false" maxlength="300" placeholder="yourshop.com" value="' + esc( ab.link || '' ) + '">' +
			'<label class="a-label a-ab-sub" for="a-ab-link-name">' + __( 'Name for it', 'stubli' ) + ' <span class="muted" style="font-weight:400">' + __( '(optional)', 'stubli' ) + '</span></label><input id="a-ab-link-name" class="a-field" type="text" maxlength="30" placeholder="' + esc( __( 'My shop', 'stubli' ) ) + '" value="' + esc( ab.linkLabel || '' ) + '">' +
			'<p class="a-help">' + __( 'One link under your bio, for your shop, newsletter or website. Everything else fits in Favourites.', 'stubli' ) + '</p>' +
			( '<label class="a-label" for="a-ab-pro">' + __( 'Pronouns', 'stubli' ) + ' <span class="muted" style="font-weight:400">' + __( '(optional)', 'stubli' ) + '</span></label><input id="a-ab-pro" class="a-field" type="text" maxlength="30" value="' ) + esc( ab.pronouns ) + '" placeholder="' + esc( __( 'she/her, they/them…', 'stubli' ) ) + '">' +
			( '<h2 class="a-label">' + __( 'Cards about you', 'stubli' ) + '</h2><p class="muted" style="margin:-4px 0 12px">' + _f( __( 'Up to %s cards sit behind your bio on your page. Short answers work best, and people can reply to each one.', 'stubli' ), ab.max ) ) + ( '' + '</p>' ) +
			ab.cards.map( function ( c, k ) {
				return '<div class="a-card a-pedit">' + ( ab.picking === k ? picker( k ) :
					'<div class="a-row"><label class="a-label" style="margin:0" for="a-pa-' + k + '">' + esc( c.q ) + '</label><span><button type="button" class="a-text-btn" data-change="' + k + ( '">' + __( 'Change', 'stubli' ) + '</button><button type="button" class="a-text-btn" data-remove="' ) + k + '" aria-label="' + esc( _f( __( 'Remove %s', 'stubli' ), c.q ) ) + ( '">' + __( 'Remove', 'stubli' ) + '</button></span></div>' ) +
					'<textarea id="a-pa-' + k + '" class="a-field a-grow a-pedit-a" rows="2" maxlength="' + ab.maxA + '" data-answer="' + k + '">' + esc( c.a ) + '</textarea><p class="a-count" data-answer-n="' + k + '">' + c.a.length + ' / ' + ab.maxA + '</p>' ) + '</div>';
			} ).join( '' ) +
			( ab.sk === null ? '' : '<div class="a-card a-pedit"><div class="a-row"><label class="a-label" style="margin:0" for="a-pa-sk">' + __( 'I can help with…', 'stubli' ) + '</label><span><button type="button" class="a-text-btn" data-skills-off aria-label="' + esc( _f( __( 'Remove %s', 'stubli' ), __( 'I can help with…', 'stubli' ) ) ) + '">' + __( 'Remove', 'stubli' ) + '</button></span></div>' +
				'<textarea id="a-pa-sk" class="a-field a-grow a-pedit-a" rows="3" aria-describedby="a-pa-sk-h">' + esc( ab.sk ) + '</textarea><p class="a-help" id="a-pa-sk-h">' + __( 'One on each line, up to five.', 'stubli' ) + '</p>' +
				( skKept.length ? '<p class="a-help">' + __( 'From your Library:', 'stubli' ) + '</p><div class="a-picker">' + skKept.map( function ( x ) { return '<button type="button" class="a-chip" data-skill-add="' + esc( x ) + '">' + icon( 'plus', 16 ) + esc( x ) + '</button>'; } ).join( '' ) + '</div>' : '' ) +
				// Roughly where they live (0.90.0): typed, never looked up. The Library's area is only offered.
				'<label class="a-label a-sk-al" for="a-pa-ar">' + __( 'Roughly where you live', 'stubli' ) + ' <span class="muted" style="font-weight:400">' + __( '(optional)', 'stubli' ) + '</span></label><input id="a-pa-ar" class="a-field" type="text" autocomplete="off" maxlength="' + ( ab.skD.area_length || 40 ) + '" aria-describedby="a-pa-ar-h" value="' + esc( ab.skA ) + '"><p class="a-help" id="a-pa-ar-h">' + __( 'Everyone can see this. Your town or postcode is enough, never your street.', 'stubli' ) + '</p>' +
				( ab.skD.near && ! ab.skA.trim() ? '<p class="a-help">' + __( 'From your Library:', 'stubli' ) + '</p><div class="a-picker"><button type="button" class="a-chip" data-area-add>' + icon( 'plus', 16 ) + esc( ab.skD.near ) + '</button></div>' : '' ) + '</div>' ) +
			( room || ab.sk === null ? ( ab.picking === 'new' ? '<div class="a-card a-pedit">' + picker( 'new' ) + '</div>' : '<button type="button" class="a-btn quiet wide" data-add-card>' + icon( 'plus', 18 ) + ( __( 'Add a card', 'stubli' ) + '</button>' ) ) : '' ) +
			// Arranging and renaming collections moved here from You's tab row (0.75.0); holding a tab on You still works.
			( '<h2 class="a-label" style="margin-top:24px">' + __( 'Collections', 'stubli' ) + '</h2><button type="button" class="a-btn quiet wide" data-ab-arrange>' + icon( 'sort', 18 ) + __( 'Arrange and rename collections', 'stubli' ) + '</button>' ) +
			'</main>';
		var grow = function ( t ) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
		var arr = $( '[data-ab-arrange]' ); if ( arr ) { arr.addEventListener( 'click', function () { me.arrangeNext = true; navBack( '#you' ); } ); }
		$( '#a-ab-name' ).addEventListener( 'input', function ( e ) { ab.name = e.target.value; } );
		$( '#a-ab-pro' ).addEventListener( 'input', function ( e ) { ab.pronouns = e.target.value; } );
		if ( ab.d ) {
			bindSmiley( ab.d, renderAbout );
			var cf = $( '#a-ab-cover' );
			cf.addEventListener( 'change', function () {
				var f = cf.files && cf.files[ 0 ], m = $( '[data-ab-cover-msg]' ); if ( ! f ) { return; }
				m.textContent = __( 'Opening your photo…', 'stubli' );
				loadImage( f ).then( function ( img ) { ab.cc = { img: img, rot: 0, zoom: 1, x: 0, y: 0 }; renderAbout(); },
					function () { m.textContent = __( 'That photo couldn\'t be read. Try another one.', 'stubli' ); } );
			} );
			bindCoverEditor();
			var co = $( '[data-ab-cover-off]' );
			if ( co ) { co.addEventListener( 'click', function () { send( 'DELETE', 'setup/cover', null ).then( function () { ab.d.cover = ''; ab.d.coverMsg = __( 'Cover removed.', 'stubli' ); me.p = null; renderAbout(); }, function ( e ) { toast( e.message ); } ); } ); }
			var af = $( '#a-ab-file' );
			af.addEventListener( 'change', function () {
				var f = af.files && af.files[ 0 ], m = $( '[data-ab-photo-msg]' ); if ( ! f ) { return; }
				m.textContent = __( 'Uploading…', 'stubli' );
				squareAvatar( f ).then( function ( blob ) { var fd = new FormData(); fd.append( 'photo', blob, 'profile.jpg' ); return send( 'POST', 'setup/photo', fd ); } )
					.then( function ( r ) { ab.d.avatar = r.avatar; ab.d.photo = true; ab.d.smileyOpen = false; ab.d.photoMsg = __( 'Lovely. That\'s your photo now.', 'stubli' ); me.p = null; renderAbout(); },
						function ( e ) { m.textContent = ( e && e.message ) || __( 'That photo couldn\'t be read. Try another one.', 'stubli' ); } );
			} );
		}
		var bio = $( '#a-ab-bio' ); grow( bio );
		var lk = $( '#a-ab-link' ), ln = $( '#a-ab-link-name' );
		lk.addEventListener( 'input', function () { ab.link = lk.value; } ); ln.addEventListener( 'input', function () { ab.linkLabel = ln.value; } );
		bio.addEventListener( 'keydown', function ( e ) { if ( e.key === 'Enter' ) { e.preventDefault(); } } );
		bio.addEventListener( 'input', function () { ab.bio = bio.value.replace( /\s*\n+\s*/g, ' ' ); $( '[data-ab-bio-n]' ).textContent = ab.bio.length + ' / 160'; grow( bio ); } );
		$$( '[data-answer]' ).forEach( function ( t ) { grow( t ); t.addEventListener( 'input', function () { var k = +t.dataset.answer; ab.cards[ k ].a = t.value.replace( /\s*\n+\s*/g, ' ' ); $( '[data-answer-n="' + k + '"]' ).textContent = ab.cards[ k ].a.length + ' / ' + ab.maxA; grow( t ); } ); } );
		var setQ = function ( slot, q ) {
			q = String( q || '' ).trim(); if ( ! q ) { return; }
			if ( slot === 'new' ) { ab.cards.push( { q: q, a: '' } ); slot = ab.cards.length - 1; } else { ab.cards[ +slot ].q = q; }
			ab.picking = null; ab.own = ''; renderAbout(); var t = $( '#a-pa-' + slot ); if ( t ) { t.focus(); }
		};
		$$( '[data-pick-q]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { setQ( b.dataset.slot, b.dataset.pickQ ); } ); } );
		var own = $( '[data-own-q]' ); if ( own ) { var oi = $( '#a-own-q' ); oi.addEventListener( 'input', function () { ab.own = oi.value; } ); own.addEventListener( 'click', function () { var v = oi.value.trim(); if ( ! v ) { oi.focus(); return; } setQ( own.dataset.slot, /[…?:]$/.test( v ) ? v : v + '…' ); } ); }
		var pc = $( '[data-pick-cancel]' ); if ( pc ) { pc.addEventListener( 'click', function () { ab.picking = null; renderAbout(); } ); }
		var sk = $( '#a-pa-sk' ), skOn = function ( text ) { ab.sk = text; ab.picking = null; renderAbout(); var t = $( '#a-pa-sk' ); if ( t ) { t.focus(); t.setSelectionRange( t.value.length, t.value.length ); } };
		if ( sk ) { grow( sk ); sk.addEventListener( 'input', function () { ab.sk = sk.value; grow( sk ); } ); }
		$$( '[data-pick-skills]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { ab.skA = ab.skA || ab.skD.near || ''; skOn( '' ); } ); } );
		var ar = $( '#a-pa-ar' ), aa = $( '[data-area-add]' ); if ( ar ) { ar.addEventListener( 'input', function () { ab.skA = ar.value; } ); }
		if ( aa ) { aa.addEventListener( 'click', function () { ab.skA = ab.skD.near; renderAbout(); $( '#a-pa-ar' ).focus(); } ); }
		$$( '[data-skill-add]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { skOn( skLines().concat( [ b.dataset.skillAdd ] ).join( '\n' ) ); } ); } );
		var so = $( '[data-skills-off]' ); if ( so ) { so.addEventListener( 'click', function () { ab.sk = null; renderAbout(); } ); }
		var add = $( '[data-add-card]' ); if ( add ) { add.addEventListener( 'click', function () { ab.picking = 'new'; renderAbout(); var f = $( '[data-pick-q]' ); if ( f ) { f.focus(); } } ); }
		$$( '[data-change]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { ab.picking = +b.dataset.change; renderAbout(); } ); } );
		$$( '[data-remove]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { ab.cards.splice( +b.dataset.remove, 1 ); renderAbout(); } ); } );
		$( '[data-ab-save]' ).addEventListener( 'click', function () {
			var empty = ab.cards.filter( function ( c ) { return ! c.a.trim(); } )[ 0 ];
			if ( empty ) { ab.error = _f( __( 'Write an answer for "%s", or remove that card.', 'stubli' ), empty.q ); renderAbout(); return; }
			if ( ! ab.name.trim() ) { ab.error = __( 'Add the name people should see.', 'stubli' ); renderAbout(); $( '#a-ab-name' ).focus(); return; }
			var cover = ab.cc && ab.ccUse ? ab.ccUse() : Promise.resolve();
			ab.busy = true; ab.error = ''; renderAbout();
			cover.then( function () { return send( 'POST', 'skills', { skills: skLines(), area: ab.skA.trim() } ); } ).then( function () { return Promise.all( [ send( 'POST', 'prompts', { prompts: ab.cards } ), send( 'POST', 'setup', { bio: ab.bio, name: ab.name.trim(), pronouns: ab.pronouns.trim(), link: ( ab.link || '' ).trim(), link_label: ( ab.linkLabel || '' ).trim() } ) ] ); } ).then( function ( r ) {
				me.p = null; me.i = 0; ab = null; abPre = null; navExit( /^about$/, '#you' ); toast( __( 'Your page is updated.', 'stubli' ) );
			}, function ( e ) { ab.busy = false; ab.error = e.message; renderAbout(); } );
		} );
	}

	/* ── Notes: private replies (Q48) ── */
	var nt = { loaded: false, inbox: [], requests: [], done: {} };
	function loadNotes() {
		return send( 'GET', 'notes', null ).then( function ( r ) { nt.inbox = r.inbox || []; nt.requests = r.requests || []; nt.loaded = true; B.requests = nt.requests.length; }, function () { nt.loaded = true; } );
	}
	function contactLink( c ) {
		c = String( c || '' ).trim();
		if ( /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test( c ) ) { return { href: 'mailto:' + c, label: __( 'Write back by email', 'stubli' ) }; }
		if ( /^\+?[\d\s()\-]{7,}$/.test( c ) ) { return { href: 'tel:' + c.replace( /[^\d+]/g, '' ), label: __( 'Call or text', 'stubli' ) }; }
		return null;
	}
	/* A letter from someone without a Stubli (0.52.2, Celestine 14 Nov): reply by email, text or call, or copy what
	   they left; the email opens with their note quoted. */
	function guestReply( name, l ) {
		var c = String( l.contact || '' ).trim(), k = contactLink( c ), out = '<div class="a-card a-lt-guest"><p class="muted">' + esc( _f( __( '%s doesn\'t have a Stubli, so you can\'t write back here.', 'stubli' ), name ) ) + '</p>';
		if ( k && k.href.indexOf( 'mailto:' ) === 0 ) {
			var q = String( l.text || '' ).split( '\n' ).map( function ( x ) { return '> ' + x; } ).join( '\n' );
			var mail = k.href + '?subject=' + encodeURIComponent( B.name ? _f( __( 'Your note to %s', 'stubli' ), B.name ) : __( 'Your note', 'stubli' ) ) + '&body=' + encodeURIComponent( '\n\n' + q );
			out += '<div class="a-actions"><a class="a-btn" href="' + esc( mail ) + '">' + icon( 'mail', 18 ) + __( 'Reply by email', 'stubli' ) + '</a></div><p class="a-help">' + esc( c ) + '</p>';
		} else if ( k ) {
			var num = k.href.replace( /^tel:/, '' );
			out += '<div class="a-actions"><a class="a-btn" href="sms:' + esc( num ) + '">' + __( 'Send a text', 'stubli' ) + '</a><a class="a-btn quiet" href="' + esc( k.href ) + '">' + __( 'Call', 'stubli' ) + '</a></div><p class="a-help">' + esc( c ) + '</p>';
		} else if ( c ) {
			out += '<p>' + esc( _f( __( 'How to reach %s:', 'stubli' ), name ) ) + ' <strong>' + esc( c ) + '</strong></p><div class="a-actions"><button type="button" class="a-btn quiet" data-lt-copy="' + esc( c ) + '">' + __( 'Copy', 'stubli' ) + '</button></div>';
		} else {
			out += '<p class="a-help">' + esc( _f( __( '%s didn\'t leave a way to reply.', 'stubli' ), name ) ) + '</p>';
		}
		return out + '</div>';
	}
	/* ── Letters: one conversation per person, like letters between friends ── */
	var lt = { loaded: false, requests: [], convs: [], done: {}, thread: null };
	function loadLetters() {
		return send( 'GET', 'letters', null ).then( function ( r ) { lt.requests = r.requests || []; lt.convs = r.conversations || []; lt.loaded = true; refreshDots( true ); }, function ( e ) { lt.loaded = true; lt.error = ( e && e.message ) || ''; } );
	}
	function letterTime( iso ) {
		var t = new Date( iso ), now = new Date();
		if ( isNaN( t ) ) { return ''; }
		if ( t.toDateString() === now.toDateString() ) { return t.toLocaleTimeString( [], { hour: '2-digit', minute: '2-digit' } ); }
		if ( now - t < 6 * 86400000 ) { return t.toLocaleDateString( [], { weekday: 'short' } ); }
		return t.toLocaleDateString( [], { day: 'numeric', month: 'short' } );
	}
	function viewLetters() {
		renderLetters();
		loadLetters().then( function () { if ( location.hash === '#letters' ) { renderLetters(); } } );
	}
	function requestCard( n ) {
		var d = lt.done[ n.id ];
		if ( d ) { return '<div class="a-card a-note is-done"><p role="status" style="margin:0">' + esc( d ) + '</p></div>'; }
		var who = n.kind === 'guest' ? __( 'no Stubli', 'stubli' ) : hostOf( n.site );
		return '<div class="a-card a-note a-lt-req"><div class="a-wait-head">' + face( n.avatar, n.name, 36 ) +
			'<span><strong>' + esc( unent( n.name ) ) + '</strong> <span class="muted">' + esc( who ) + ' · ' + esc( gentle( n.date ) ) + '</span></span></div>' +
			( n.prompt ? '<p class="muted small a-note-re">' + _f( __( 'Replying to “%s”', 'stubli' ), esc( n.prompt.q ) ) + '</p>' : '' ) +
			'<p class="a-note-text">' + esc( n.text ) + '</p>' +
			'<div class="a-wait-acts"><button type="button" class="a-btn" data-lt="accept" data-id="' + n.id + '">' + __( 'Accept', 'stubli' ) + '</button>' +
			'<button type="button" class="a-btn quiet" data-lt="delete" data-id="' + n.id + '">' + __( 'Delete', 'stubli' ) + '</button>' +
			'<button type="button" class="a-text-btn a-block" data-lt="block" data-id="' + n.id + '">' + __( 'Block', 'stubli' ) + '</button></div></div>';
	}
	function renderLetters() {
		var body;
		if ( ! lt.loaded ) {
			body = '<div class="a-feed-skel" aria-hidden="true"><span style="height:72px"></span><span style="height:72px"></span><span style="height:72px"></span></div><p class="sr" role="status">' + __( 'Loading…', 'stubli' ) + '</p>';
		} else {
			var reqs = lt.requests;
			body = ( reqs.length ? '<h2 class="a-label">' + __( 'Waiting for your OK', 'stubli' ) + '</h2><p class="muted small" style="margin:-4px 0 10px">' + __( 'From people you don\'t follow. Accept once, and their next letters come straight to Conversations.', 'stubli' ) + '</p>' + reqs.map( requestCard ).join( '' ) : '' ) +
				( '<h2 class="a-label">' + __( 'Conversations', 'stubli' ) + '</h2>' ) +
				( lt.convs.length ? '<ul class="a-lt-list" role="list">' + lt.convs.map( function ( c ) {
					var last = ( c.last.dir === 'out' ? __( 'You:', 'stubli' ) + ' ' : '' ) + c.last.text;
					return '<li><a class="a-lt-row' + ( c.unread ? ' is-unread' : '' ) + '" href="#letters/' + encodeURIComponent( c.with ) + '">' + face( c.avatar, c.name, 44 ) +
						'<span class="a-lt-mid"><span class="a-lt-name">' + esc( unent( c.name ) ) + ( c.unread ? '<span class="sr"> ' + __( '(new)', 'stubli' ) + '</span>' : '' ) + '</span><span class="a-lt-last">' + esc( last ) + '</span></span>' +
						'<span class="a-lt-when">' + esc( letterTime( c.last.date ) ) + ( c.unread ? '<span class="a-lt-dot" aria-hidden="true"></span>' : '' ) + '</span></a></li>';
				} ).join( '' ) + '</ul>' : '<p class="muted">' + __( 'No letters yet. Tap New letter to write to someone you follow. Letters people write to you arrive here too.', 'stubli' ) + '</p>' ) +
				'<p class="a-help" style="margin-top:20px">' + __( 'Letters are private: only you and the person you write to see them. They aren\'t end-to-end encrypted, so for anything very sensitive, use a messaging app.', 'stubli' ) + '</p>';
		}
		root.innerHTML = '<main class="a-main" id="main">' + topRow() + '<div class="a-lt-top"><h1 class="a-greet">' + __( 'Letters', 'stubli' ) + '</h1><a class="a-btn a-lt-new" href="#letters/new">' + icon( 'pen', 16 ) + __( 'New letter', 'stubli' ) + '</a></div>' + body + '</main>' + bar( 'letters' );
		$$( '[data-lt]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				var id = +b.dataset.id, act = b.dataset.lt;
				$$( '[data-lt][data-id="' + id + '"]' ).forEach( function ( x ) { x.disabled = true; } );
				send( 'POST', 'notes/' + id, { action: act } ).then( function () {
					if ( act === 'accept' ) { loadLetters().then( renderLetters ); return; }
					lt.done[ id ] = act === 'block' ? __( 'Blocked quietly. Nothing more from them will arrive, and they aren\'t told.', 'stubli' ) : __( 'Deleted.', 'stubli' );
					refreshUnread(); renderLetters();
				}, function ( e ) { $$( '[data-lt][data-id="' + id + '"]' ).forEach( function ( x ) { x.disabled = false; } ); toast( e.message ); } );
			} );
		} );
	}
	/* New letter (0.54.0, Celestine 20 Nov: "as easy as on Instagram"): pick someone you follow, write, send. */
	function originOf( u ) { var m = /^(https?:\/\/[^\/?#]+)/i.exec( String( u || '' ) ); return m ? m[ 1 ].toLowerCase() : ''; }
	function loadFollows() {
		if ( pp.loaded ) { return Promise.resolve(); }
		return send( 'GET', 'follows', null ).then( function ( r ) { pp.list = Array.isArray( r ) ? r : []; pp.loaded = true; }, function () {} );
	}
	// The follow at an address (was also named followOf, which the Home one below hid: fixed in 0.66.0).
	function followAt( origin ) { return ( pp.list || [] ).filter( function ( f ) { return originOf( f.site_url ) === origin; } )[ 0 ] || null; }
	var nl = { q: '' };
	function viewNewLetter() {
		nl.q = '';
		renderNewLetter();
		loadFollows().then( function () { if ( location.hash === '#letters/new' ) { renderNewLetter(); } } );
	}
	function newLetterRows() {
		var q = nl.q.trim().toLowerCase(), list = ( pp.list || [] ).filter( function ( f ) { return ! q || ( ( f.name || '' ) + ' ' + hostOf( f.site_url ) ).toLowerCase().indexOf( q ) > -1; } );
		if ( ! list.length ) { return '<p class="muted" role="status">' + ( q ? __( 'Nobody you follow matches that.', 'stubli' ) : '' ) + '</p>'; }
		return '<ul class="a-lt-list" role="list">' + list.map( function ( f ) {
			var host = hostOf( f.site_url ), name = unent( f.name || host );
			return '<li><a class="a-lt-row" href="#letters/' + encodeURIComponent( originOf( f.site_url ) ) + '">' + face( f.avatar_url, name, 44 ) +
				'<span class="a-lt-mid"><span class="a-lt-name">' + esc( name ) + '</span><span class="a-lt-last">' + esc( host ) + '</span></span><span class="a-lt-when" aria-hidden="true">' + icon( 'chev', 18 ) + '</span></a></li>';
		} ).join( '' ) + '</ul>';
	}
	function renderNewLetter() {
		var body;
		if ( ! pp.loaded ) {
			body = '<div class="a-feed-skel" aria-hidden="true"><span style="height:64px"></span><span style="height:64px"></span></div><p class="sr" role="status">' + __( 'Loading…', 'stubli' ) + '</p>';
		} else if ( ! pp.list.length ) {
			body = '<p class="muted">' + __( 'You don\'t follow anyone yet. Follow someone first, then write to them here.', 'stubli' ) + '</p><div class="a-actions"><a class="a-btn" href="#discover">' + __( 'Find people', 'stubli' ) + '</a></div>';
		} else {
			body = '<h2 class="a-label">' + __( 'Who to?', 'stubli' ) + '</h2>' +
				( pp.list.length > 8 ? '<label class="sr" for="a-nl-q">' + __( 'Search the people you follow', 'stubli' ) + '</label><input id="a-nl-q" class="a-field" type="search" placeholder="' + esc( __( 'Search…', 'stubli' ) ) + '" value="' + esc( nl.q ) + '" style="margin-bottom:8px">' : '' ) +
				'<div data-nl-rows>' + newLetterRows() + '</div>';
		}
		root.innerHTML = '<header class="a-head"><a class="a-text-btn" href="#letters" aria-label="' + esc( __( 'Back to Letters', 'stubli' ) ) + '">' + icon( 'back', 22 ) + '</a><h1>' + __( 'New letter', 'stubli' ) + '</h1><span></span></header><main class="a-main" id="main">' + body + '</main>';
		var q = $( '#a-nl-q' ); if ( q ) { q.addEventListener( 'input', function () { nl.q = q.value; $( '[data-nl-rows]' ).innerHTML = newLetterRows(); } ); }
	}
	function refreshUnread() { refreshDots( true ); }
	// The Letters and What's new dots and the app's icon, asked once when you come back to the app and after Letters
	// loads (0.67.1, audit B4). One small request, never a timer: nothing else refreshes by itself.
	var dotsAt = Date.now();
	function refreshDots( force ) {
		if ( document.hidden || ( ! force && Date.now() - dotsAt < 30 * 1000 ) ) { return; }
		dotsAt = Date.now();
		send( 'GET', 'dots', null ).then( setDots, function () {} );
	}
	function setDots( r ) {
		if ( ! r || typeof r.unread !== 'number' ) { return; }
		var same = B.unread === r.unread && B.waiting === r.waiting;
		B.unread = r.unread; B.waiting = r.waiting || 0;
		appBadge( B.unread );
		var old = root.querySelector( '.a-bar' ); if ( same || ! old ) { return; }
		var cur = old.querySelector( '[aria-current="page"]' ), t = document.createElement( 'div' );
		t.innerHTML = bar( cur ? cur.getAttribute( 'href' ).slice( 1 ) : '' );
		old.parentNode.replaceChild( t.firstElementChild, old );
	}
	document.addEventListener( 'visibilitychange', function () { refreshDots( false ); } );
	window.addEventListener( 'focus', function () { refreshDots( false ); } );
	window.addEventListener( 'pageshow', function ( e ) { if ( e.persisted ) { refreshDots( true ); } } );
	// Letters look like letters (0.56.0, Celestine 21 Nov: "make it look like email… like personal sites in the
	// early 2000s"): each letter is a full-width card with who wrote it and when, oldest first; no chat bubbles and
	// no typing bar. Write back opens a page of its own (#letters/<who>/write). Nothing updates by itself.
	function threadFor( w ) {
		if ( ! lt.thread || lt.thread.with !== w ) { lt.thread = { with: w, letters: null, text: '', busy: false, error: '' }; }
		return lt.thread;
	}
	function loadThread( th, then ) {
		if ( ! lt.loaded ) { loadLetters().then( function () { if ( lt.thread === th ) { then(); } } ); }
		if ( ! pp.loaded ) { loadFollows().then( function () { if ( lt.thread === th ) { then(); } } ); }
		send( 'GET', 'letters/thread?with=' + encodeURIComponent( th.with ), null ).then( function ( l ) {
			th.letters = Array.isArray( l ) ? l : []; if ( lt.thread === th ) { then( true ); }
			// Opening a conversation marks its letters read.
			send( 'POST', 'letters/thread', { with: th.with } ).then( function ( r ) { B.unread = r.unread || 0; lt.convs.forEach( function ( c ) { if ( c.with === th.with ) { c.unread = false; } } ); }, function () {} );
		}, function ( e ) { th.letters = []; th.error = e.message; if ( lt.thread === th ) { then(); } } );
	}
	function threadWho( th ) {
		var c = lt.convs.filter( function ( x ) { return x.with === th.with; } )[ 0 ] || {}, letters = th.letters;
		var lastIn = letters ? letters.filter( function ( l ) { return l.dir === 'in'; } ).slice( -1 )[ 0 ] : null;
		var fw = /^https?:\/\//.test( th.with ) ? followAt( originOf( th.with ) ) : null;
		var name = c.name || ( lastIn && lastIn.name ) || ( fw && fw.name ) || '', site = c.site || ( lastIn && lastIn.site ) || ( fw && fw.site_url ) || ( /^https?:\/\//.test( th.with ) ? th.with : '' );
		if ( ! name && site ) { name = hostOf( site ); }
		var fo = fw || ( site ? followAt( originOf( site ) ) : null );
		return { name: unent( name ), site: site, guest: c.kind === 'guest' || !! ( lastIn && lastIn.kind === 'guest' ), av: c.avatar || ( fw && fw.avatar_url ) || '', lastIn: lastIn, fid: fo && +fo.id ? +fo.id : 0 };
	}
	function letterWhen( iso ) {
		var d = new Date( iso );
		return d.toLocaleDateString( [], { weekday: 'long', day: 'numeric', month: 'long' } ) + ', ' + d.toLocaleTimeString( [], { hour: '2-digit', minute: '2-digit' } );
	}
	// A letter opened from someone's page or Following goes Back there (0.66.0); else to Letters.
	function openedFrom( def ) { var u = nav.h[ tm.idx - 1 ]; return undefined !== u && /^(friend\/\d+|discover)$/.test( u ) ? '#' + u : def; }
	// In a conversation, the name opens that person's page in the app when you follow them (0.66.0, audit L2).
	function threadHead( p, back, title, link ) {
		// Name over address, each on one line (cut with … when long), also inside the link to their page (0.74.1, iPhone check:
		// in the link the two ran together and the name wrapped).
		var who = ( p.av ? face( p.av, p.name, 28 ) : '' ) + '<span class="a-lt-names"><span class="a-lt-name">' + esc( title ) + '</span>' + ( p.site && ! p.guest && hostOf( p.site ) !== p.name ? '<small class="muted">' + esc( hostOf( p.site ) ) + '</small>' : '' ) + '</span>';
		if ( link && p.fid && ! p.guest ) { who = '<a class="a-lt-who" href="#friend/' + p.fid + '">' + who + '</a>'; }
		return '<header class="a-head a-lt-head"><a class="a-text-btn" href="' + esc( back ) + '" aria-label="' + esc( '#letters' === back ? __( 'Back to Letters', 'stubli' ) : __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + '</a><h1>' + who + '</h1><span></span></header>';
	}
	function viewThread( w ) {
		var th = threadFor( w );
		renderThread();
		loadThread( th, renderThread );
	}
	function renderThread( scroll ) {
		var th = lt.thread, p = threadWho( th ), letters = th.letters, name = p.name, enc = encodeURIComponent( th.with );
		// A conversation with no letters yet goes straight to writing the first one.
		if ( letters && ! letters.length && p.site && ! p.guest && ! th.error ) { goReplace( '#letters/' + enc + '/write' ); return; }
		var body = ! letters ? '<div class="a-feed-skel" aria-hidden="true"><span style="height:120px"></span><span style="height:120px"></span></div>' : letters.map( function ( l ) {
			var out = '';
			if ( l.prompt ) { out += letterCard( l.prompt, l.dir === 'in' ? __( 'Replying to your card', 'stubli' ) : __( 'Replying to their card', 'stubli' ) ); }
			// Your own letter can change for 15 minutes after sending (0.71.0); a changed letter says so on both sides.
			var editing = l.id && th.editing === l.id, canEdit = l.dir === 'out' && l.id && l.edit_by && new Date( l.edit_by ).getTime() > Date.now();
			var words = editing ? '<label class="sr" for="a-lt-edit">' + __( 'Your letter', 'stubli' ) + '</label><textarea id="a-lt-edit" class="a-field a-lt-edit" rows="6" maxlength="1000">' + esc( th.editText ) + '</textarea>' +
				'<p class="muted small">' + esc( _f( __( 'Your new words replace the letter on %s\'s Stubli too, marked "Edited".', 'stubli' ), name ) ) + '</p>' +
				( th.editErr ? '<p class="a-lt-failed" role="alert">' + esc( th.editErr ) + '</p>' : '' ) +
				'<div class="a-row a-lt-acts"><button type="button" class="a-btn" data-lt-edit-save' + ( th.editBusy || ! th.editText.trim() ? ' disabled' : '' ) + '>' + ( th.editBusy ? __( 'Saving…', 'stubli' ) : __( 'Save', 'stubli' ) ) + '</button><button type="button" class="a-text-btn" data-lt-edit-cancel>' + __( 'Cancel', 'stubli' ) + '</button></div>' :
				'<p class="a-lt-text">' + esc( l.text ) + '</p>' + ( canEdit ? '<p class="a-lt-acts"><button type="button" class="a-text-btn" data-lt-edit="' + l.id + '">' + __( 'Edit', 'stubli' ) + '</button></p>' : '' );
			return out + '<article class="a-lt-letter ' + ( l.dir === 'out' ? 'is-me' : 'is-them' ) + '"><p class="a-lt-from"><strong>' + esc( l.dir === 'out' ? __( 'From you', 'stubli' ) : _f( __( 'From %s', 'stubli' ), l.name ? unent( l.name ) : name ) ) + '</strong><span class="muted">' + esc( letterWhen( l.date ) ) + ( l.edited ? ' · ' + __( 'Edited', 'stubli' ) : '' ) + '</span></p>' + words +
				( l.dir === 'out' && l.state === 'failed' ? '<p class="a-lt-failed">' + __( 'Not delivered', 'stubli' ) + '</p>' : '' ) + '</article>';
		} ).join( '' );
		var guestNote = p.guest && p.lastIn ? guestReply( name, p.lastIn ) : '';
		var write = letters && letters.length && p.site && ! p.guest ? '<p class="a-lt-write"><a class="a-btn wide" href="#letters/' + enc + '/write">' + icon( 'pen', 16 ) + __( 'Write back', 'stubli' ) + '</a></p>' : '';
		// Delete the whole conversation (0.52.2, Celestine 14 Nov): asks once, right here.
		var del = ! letters || ! letters.length ? '' : th.sure ?
			'<div class="a-card a-lt-sure" role="group" aria-labelledby="a-lt-sure-h"><p id="a-lt-sure-h"><strong>' + esc( _f( __( 'Delete all letters with %s?', 'stubli' ), name ) ) + '</strong> ' +
				esc( p.guest ? __( 'You can\'t undo this.', 'stubli' ) : _f( __( 'You can\'t undo this. %s\'s own copies stay with %s.', 'stubli' ), name, name ) ) + '</p>' +
				'<div class="a-actions"><button type="button" class="a-btn a-danger" data-lt-del-yes' + ( th.deleting ? ' disabled' : '' ) + '>' + ( th.deleting ? __( 'Deleting…', 'stubli' ) : __( 'Delete conversation', 'stubli' ) ) + '</button><button type="button" class="a-btn quiet" data-lt-del-no>' + __( 'Keep it', 'stubli' ) + '</button></div></div>' :
			'<p class="a-lt-del"><button type="button" class="a-text-btn a-danger-text" data-lt-del>' + icon( 'trash', 16 ) + __( 'Delete this conversation', 'stubli' ) + '</button></p>';
		root.innerHTML = threadHead( p, openedFrom( '#letters' ), name, true ) +
			'<main class="a-main a-lt-thread" id="main">' + body + ( th.error ? '<div class="a-notice" role="alert"><p>' + esc( th.error ) + '</p></div>' : '' ) + guestNote + write + del + '</main>';
		if ( scroll ) { window.scrollTo( 0, document.body.scrollHeight ); }
		$$( '[data-lt-edit]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var id = +b.dataset.ltEdit, l = ( th.letters || [] ).filter( function ( x ) { return x.id === id; } )[ 0 ];
			if ( ! l ) { return; }
			th.editing = id; th.editText = l.text; th.editErr = ''; th.editBusy = false; renderThread();
			var t = $( '#a-lt-edit' ); if ( t ) { t.focus(); t.setSelectionRange( t.value.length, t.value.length ); }
		} ); } );
		var et = $( '#a-lt-edit' ), es = $( '[data-lt-edit-save]' ), ec = $( '[data-lt-edit-cancel]' );
		if ( et ) { et.addEventListener( 'input', function () { th.editText = et.value; if ( es ) { es.disabled = ! et.value.trim() || th.editBusy; } } ); }
		if ( ec ) { ec.addEventListener( 'click', function () { var id = th.editing; th.editing = 0; th.editErr = ''; renderThread(); var e = $( '[data-lt-edit="' + id + '"]' ); if ( e ) { e.focus(); } } ); }
		if ( es ) { es.addEventListener( 'click', function () {
			var id = th.editing; th.editBusy = true; th.editErr = ''; renderThread();
			send( 'POST', 'letters/' + id, { text: th.editText.trim() } ).then( function ( r ) {
				th.editBusy = false; th.editing = 0;
				if ( r && r.letter ) { th.letters = ( th.letters || [] ).map( function ( x ) { return x.id === id ? r.letter : x; } ); }
				if ( lt.thread === th ) { renderThread(); }
				toast( r && r.changed ? __( 'Letter changed.', 'stubli' ) : __( 'Nothing changed.', 'stubli' ) );
			}, function ( e ) { th.editBusy = false; th.editErr = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); if ( lt.thread === th ) { renderThread(); } } );
		} ); }
		var dl = $( '[data-lt-del]' ); if ( dl ) { dl.addEventListener( 'click', function () { th.sure = true; renderThread(); var y = $( '[data-lt-del-no]' ); if ( y ) { y.focus(); } } ); }
		var dn = $( '[data-lt-del-no]' ); if ( dn ) { dn.addEventListener( 'click', function () { th.sure = false; renderThread(); var z = $( '[data-lt-del]' ); if ( z ) { z.focus(); } } ); }
		var dy = $( '[data-lt-del-yes]' ); if ( dy ) { dy.addEventListener( 'click', function () {
			th.deleting = true; renderThread();
			send( 'DELETE', 'letters/thread?with=' + encodeURIComponent( th.with ), null ).then( function ( r ) {
				B.unread = r && typeof r.unread === 'number' ? r.unread : B.unread;
				lt.convs = lt.convs.filter( function ( x ) { return x.with !== th.with; } ); lt.thread = null; lt.loaded = false;
				toast( __( 'Conversation deleted.', 'stubli' ) ); location.hash = '#letters';
			}, function ( e ) { th.deleting = false; th.sure = false; th.error = e.message; renderThread(); } );
		} ); }
		var cp = $( '[data-lt-copy]' ); if ( cp ) { cp.addEventListener( 'click', function () {
			var v = cp.getAttribute( 'data-lt-copy' ), ok = function () { cp.textContent = __( 'Copied', 'stubli' ); };
			if ( navigator.clipboard && navigator.clipboard.writeText ) { navigator.clipboard.writeText( v ).then( ok, function () {} ); }
		} ); }
	}
	// The card of theirs a letter answers, as this app last saw it (0.89.0): key is a prompt's place, or s for what they
	// can help with. Null after a reload; the letter still carries the card, their site quotes it.
	function theirCard( w, key ) {
		var pr = fr.d && originOf( fr.d.site_url ) === w && fr.live && fr.live.profile, sk = pr && pr.skills, area = pr && pr.skills_area, f;
		if ( key !== 's' ) { return ( pr && pr.prompts && pr.prompts[ +key ] ) || null; }
		if ( ! sk || ! sk.length ) { f = ( lib.find.res || [] ).filter( function ( r ) { return originOf( r.site ) === w && r.skills; } )[ 0 ] || {}; sk = f.skills; area = f.skills_area; }
		return sk && sk.length ? { q: skillsHead( area ), a: sk.join( ', ' ) } : null;
	}
	function letterCard( c, words ) { return '<div class="a-lt-card"><span>' + words + '</span><q>' + esc( c.q ) + ' ' + esc( c.a ) + '</q></div>'; }
	// Writing a letter: a page of its own, "To <name>", with the letter being answered quoted underneath.
	function viewWrite( w, key ) {
		var th = threadFor( w );
		th.key = key || ''; th.card = th.key ? theirCard( w, th.key ) : null;
		renderWrite();
		if ( ! th.letters ) { loadThread( th, function () { if ( $( '#a-lt-text' ) ) { th.text = $( '#a-lt-text' ).value; } renderWrite(); } ); }
	}
	function renderWrite() {
		var th = lt.thread, p = threadWho( th ), letters = th.letters, name = p.name, enc = encodeURIComponent( th.with );
		var first = letters && ! letters.length, last = letters && letters.length ? letters[ letters.length - 1 ] : null;
		var intro = first ? '<div class="a-lt-first">' + ( p.av ? face( p.av, name, 56 ) : '' ) + '<p><strong>' + esc( _f( __( 'Write to %s', 'stubli' ), name ) ) + '</strong></p><p class="muted small">' + esc( _f( __( 'Only you two see it. If %s doesn\'t follow you yet, your first letter waits for %s\'s OK.', 'stubli' ), name, name ) ) + '</p></div>' : '';
		var quote = last ? '<div class="a-lt-quote"><p class="muted small">' + esc( last.dir === 'out' ? _f( __( 'You wrote on %s:', 'stubli' ), letterWhen( last.date ) ) : _f( __( '%1$s wrote on %2$s:', 'stubli' ), name, letterWhen( last.date ) ) ) + '</p><p>' + esc( last.text.length > 600 ? last.text.slice( 0, 600 ) + '…' : last.text ) + '</p></div>' : '';
		var can = p.site && ! p.guest;
		root.innerHTML = threadHead( p, first ? openedFrom( '#letters' ) : th.key ? openedFrom( '#letters/' + enc ) : '#letters/' + enc, _f( __( 'To %s', 'stubli' ), name ) ) +
			'<main class="a-main a-lt-writing" id="main">' + intro + ( th.card ? letterCard( th.card, __( 'Replying to their card', 'stubli' ) ) : '' ) + ( th.error ? '<div class="a-notice" role="alert"><p>' + esc( th.error ) + '</p></div>' : '' ) +
			( can ? '<label class="sr" for="a-lt-text">' + __( 'Your letter', 'stubli' ) + '</label><textarea id="a-lt-text" class="a-field" rows="10" maxlength="1000" placeholder="' + esc( _f( __( 'Dear %s,', 'stubli' ), name.split( ' ' )[ 0 ] ) ) + '">' + esc( th.text ) + '</textarea>' +
				'<div class="a-actions a-lt-send"><button type="button" class="a-btn" data-lt-send' + ( th.busy || ! th.text.trim() ? ' disabled' : '' ) + '>' + ( th.busy ? __( 'Sending…', 'stubli' ) : __( 'Send letter', 'stubli' ) ) + '</button></div>' : '' ) +
			quote + '</main>';
		var t = $( '#a-lt-text' ), b = $( '[data-lt-send]' );
		if ( ! t ) { return; }
		if ( ! th.busy ) { t.focus(); t.setSelectionRange( t.value.length, t.value.length ); }
		t.addEventListener( 'input', function () { th.text = t.value; b.disabled = ! th.text.trim() || th.busy; } );
		b.addEventListener( 'click', function () {
			th.busy = true; th.error = ''; b.disabled = true; b.textContent = __( 'Sending…', 'stubli' );
			send( 'POST', 'notes/send', { to: p.site, text: th.text, reply: p.lastIn ? p.lastIn.id : 0, prompt: th.key === 's' ? -2 : th.key ? +th.key : -1 } ).then( function () {
				th.letters = ( th.letters || [] ).concat( [ { id: 0, dir: 'out', text: th.text, prompt: th.card, date: new Date().toISOString(), state: 'sent' } ] );
				th.text = ''; th.busy = false; lt.loaded = false; toast( __( 'Letter sent.', 'stubli' ) );
				goReplace( '#letters/' + enc );
			}, function ( e ) { th.busy = false; th.error = e.message; renderWrite(); } );
		} );
	}

	/* ── Following: who you follow, and who is a friend (Q44) ── */
	var pp = { loaded: false, loading: false, list: [], msg: '', at: 0, ask: 0, busy: false, menu: 0 };
	// The list itself, nothing before it (0.83.0, Celestine 29 Dec: "how can I access my friends list more easily"): a
	// picture and a name open their page; Friend is a quiet word; Write, Library, Friend and Unfollow are behind ⋯.
	function peopleCard() {
		var list = pp.list || [], nameOf = function ( f ) { return f.name || hostOf( f.site_url ); };
		var msg = pp.msg ? '<p class="a-help" role="status">' + esc( pp.msg ) + '</p>' : '', there = pp.at && list.some( function ( f ) { return +f.id === +pp.at; } );
		list = list.slice().sort( function ( a, b ) { return nameOf( a ).localeCompare( nameOf( b ), undefined, { sensitivity: 'base' } ); } );
		return '<section class="a-card" data-people>' + ( there ? '' : msg ) + ( list.length ? '<ul class="a-people">' + list.map( function ( f ) {
			var name = nameOf( f ), open = +pp.menu === +f.id;
			return '<li><a class="a-people-name" href="#friend/' + f.id + '">' + face( f.avatar_url, name, 48 ) + '<strong>' + esc( name ) + '</strong></a>' +
				( f.friend ? '<span class="a-people-friend">' + __( 'Friend', 'stubli' ) + '</span>' : '' ) +
				'<span class="a-people-more"><button type="button" class="a-text-btn" data-people-more="' + f.id + '" aria-haspopup="true" aria-expanded="' + ( open ? 'true' : 'false' ) + '" aria-label="' + esc( __( 'Options', 'stubli' ) + ' ' + name ) + '">' + icon( 'dots', 20 ) + '</button>' +
				( open ? '<span class="a-fr-menu a-people-menu" data-people-menu><a class="a-fr-menu-i a-people-lib" href="#letters/' + encodeURIComponent( originOf( f.site_url ) ) + '" aria-label="' + esc( _f( __( 'Write to %s', 'stubli' ), name ) ) + '">' + icon( 'mail', 18 ) + __( 'Write', 'stubli' ) + '</a>' +
					'<a class="a-fr-menu-i a-people-lib" href="#library/of/' + f.id + '">' + icon( 'shelf', 18 ) + __( 'Library', 'stubli' ) + '</a>' +
					'<button type="button" class="a-fr-menu-i a-people-lib" data-friend="' + f.id + '">' + icon( 'people', 18 ) + '<span>' + ( f.friend ? __( 'Remove as friend', 'stubli' ) : __( 'Add as friend', 'stubli' ) ) + '<small>' + __( 'Friends see your friends only posts', 'stubli' ) + '</small></span></button>' +
					'<button type="button" class="a-fr-menu-i a-menu-danger" data-unfollow-ask="' + f.id + '">' + __( 'Unfollow', 'stubli' ) + '<span class="sr"> ' + esc( name ) + '</span></button></span>' : '' ) + '</span></li>' +
				( there && +pp.at === +f.id && msg ? '<li class="a-people-ask">' + msg + '</li>' : '' ) +
				( +pp.ask === +f.id ? '<li class="a-people-ask" data-unfollow-box><p><strong>' + esc( _f( __( 'Unfollow %s?', 'stubli' ), name ) ) + '</strong></p><p class="muted small">' + esc( _f( __( '%s\'s posts leave your Home, and friends only posts stop. Nobody is told.', 'stubli' ), name ) ) + '</p>' +
					'<div class="a-actions"><button type="button" class="a-btn" data-unfollow-keep>' + __( 'Keep following', 'stubli' ) + '</button><button type="button" class="a-btn quiet" data-unfollow="' + f.id + '"' + ( pp.busy ? ' disabled' : '' ) + '>' + ( pp.busy ? __( 'Unfollowing…', 'stubli' ) : __( 'Unfollow', 'stubli' ) ) + '</button></div></li>' : '' );
		} ).join( '' ) + '</ul>' : ( pp.loaded ? '<p class="muted">' + __( 'You don\'t follow anyone yet.', 'stubli' ) + '</p>' : '' ) ) + '</section>';
	}
	// Ways to have more people here: behind the list's + (its own screen), or on the page itself while you follow nobody.
	function addPeopleCards() {
		return ( '<section class="a-card" data-invite-card><h2>' + __( 'Invite a friend', 'stubli' ) ) + helpLink( 'reading-and-following/follow', __( 'following and invites', 'stubli' ) ) + ( '</h2><p class="muted">' + __( 'Send them a link. Once they\'ve set up their own Stubli, you follow each other. Each link works once, for 30 days.', 'stubli' ) + '</p>' ) +
			( '<div data-invite-out></div><button type="button" class="a-btn" data-invite>' + __( 'Create an invite link', 'stubli' ) + '</button></section>' ) +
			'<section class="a-card"><h2>' + __( 'Follow someone', 'stubli' ) + '</h2><p class="muted">' + __( 'Know someone with a Stubli? Type their address.', 'stubli' ) + '</p>' + followForm( 'you' ) + '</section>' +
			friendCard();
	}
	function viewAddPeople() {
		root.innerHTML = arrangeHead( '#discover', __( 'Add people', 'stubli' ) ) + '<main class="a-main a-people-page" id="main">' + addPeopleCards() + '</main>';
		bindInvite(); bindFollow(); bindFriend();
	}
	function redrawPeople() { swap( '[data-people]', peopleCard(), bindPeople ); }
	function bindPeople() {
		$$( '[data-people-more]' ).forEach( function ( x ) { x.addEventListener( 'click', function () {
			var id = +x.dataset.peopleMore; pp.menu = +pp.menu === id ? 0 : id; pp.ask = 0; pp.msg = ''; redrawPeople();
			var go = pp.menu ? $( '[data-people-menu] a, [data-people-menu] button' ) : $( '[data-people-more="' + id + '"]' ); if ( go ) { go.focus( { preventScroll: true } ); }
		} ); } );
		$$( '[data-people-menu] a' ).forEach( function ( a ) { a.addEventListener( 'click', function () { pp.menu = 0; } ); } );
		$$( '[data-unfollow-ask]' ).forEach( function ( x ) { x.addEventListener( 'click', function () {
			var id = +x.dataset.unfollowAsk; pp.menu = 0; pp.ask = pp.ask === id ? 0 : id; pp.msg = ''; redrawPeople();
			var y = $( '[data-unfollow-keep]' ); if ( y ) { y.focus(); }
		} ); } );
		var keep = $( '[data-unfollow-keep]' ); if ( keep ) { keep.addEventListener( 'click', function () {
			var id = pp.ask; pp.ask = 0; redrawPeople(); var back = $( '[data-people-more="' + id + '"]' ); if ( back ) { back.focus(); }
		} ); }
		var go = $( '[data-unfollow]' ); if ( go ) { go.addEventListener( 'click', function () {
			var id = +go.dataset.unfollow, f = pp.list.filter( function ( x ) { return +x.id === id; } )[ 0 ], name = f ? ( f.name || hostOf( f.site_url ) ) : '';
			pp.busy = true; redrawPeople();
			send( 'DELETE', 'follows/' + id, null ).then( function () {
				frForget( id );
				pp.list = pp.list.filter( function ( x ) { return +x.id !== id; } );
				B.friends = pp.list.filter( function ( x ) { return x.friend; } ).length;
				pp.ask = 0; pp.busy = false; pp.at = 0; pp.msg = _f( __( 'You no longer follow %s.', 'stubli' ), name ); feed.loaded = false; feed.items = []; feed.page = 1; feed.more = true;
				if ( /^#discover\/unfollow\//.test( location.hash ) ) { history.replaceState( history.state, '', '#discover' ); tmSetHere( 'discover' ); }
				if ( pp.list.length ) { redrawPeople(); } else { renderDiscover(); }
			}, function ( e ) { pp.busy = false; pp.at = id; pp.msg = e.message; redrawPeople(); } );
		} ); }
		$$( '[data-friend]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				var id = +b.dataset.friend, f = pp.list.filter( function ( x ) { return +x.id === id; } )[ 0 ], on = !( f && f.friend );
				var done = function () { pp.at = id; pp.menu = 0; redrawPeople(); var back = $( '[data-people-more="' + id + '"]' ); if ( back ) { back.focus( { preventScroll: true } ); } };
				b.disabled = true;
				send( 'PATCH', 'follows/' + id, { friend: on } ).then( function ( r ) {
					if ( f ) { f.friend = r.friend; }
					B.friends = pp.list.filter( function ( x ) { return x.friend; } ).length;
					var name = f && ( f.name || hostOf( f.site_url ) );
					pp.msg = on ? ( r.sent ? _f( __( '%s is a friend now.', 'stubli' ), name ) : _f( __( '%s is a friend now. Their Stubli couldn\'t be reached just now, so they\'ll see your friends only posts once it can (we keep trying for a week).', 'stubli' ), name ) ) : _f( __( '%s is no longer a friend. Your friends posts leave their feed at its next check.', 'stubli' ), name );
					done();
				}, function ( e ) { pp.msg = e.message; done(); } );
			} );
		} );
	}

	/* ── Yours to keep: download everything, move to another site ── */
	var kp = { loaded: false, loading: false, ar: null, busy: false, msg: '' };
	function keepCard() {
		var a = kp.ar || { state: 'none' }, body;
		if ( a.state === 'packing' ) {
			body = '<p class="a-ds-status" role="status">' + __( 'Packing your archive…', 'stubli' ) + ' ' + ( a.total ? _f( __( '%s of %s photos and videos', 'stubli' ), a.done, a.total ) : '' ) + '</p><div class="a-progress" aria-hidden="true"><span style="width:' + ( a.total ? Math.round( 100 * a.done / a.total ) : 5 ) + ( '%"></span></div><p class="a-help">' + __( 'Keep this screen open until it\'s ready. It can take a few minutes.', 'stubli' ) + '</p>' );
		} else if ( a.state === 'ready' ) {
			body = '<p class="a-ds-status" role="status">' + icon( 'check', 16 ) + _f( __( 'Your archive is ready (%s)', 'stubli' ), esc( a.size ) ) + '</p><div class="a-actions"><a class="a-btn" href="' + esc( a.download ) + ( '">' + __( 'Download', 'stubli' ) + '</a><button type="button" class="a-btn quiet" data-keep-new>' + __( 'Make a new one', 'stubli' ) + '</button></div><p class="a-help">' + _f( __( 'Kept on your site until %s, then removed.', 'stubli' ), esc( a.expires ) ) ) + '</p>';
		} else {
			body = '<button type="button" class="a-btn quiet" data-keep-start' + ( kp.busy || a.supported === false ? ' disabled' : '' ) + '>' + ( kp.busy ? __( 'Starting…', 'stubli' ) : __( 'Download everything', 'stubli' ) ) + '</button>' + ( a.supported === false ? ( '<p class="a-help">' + __( 'This host can\'t make zip files. Ask your host to turn on PHP\'s Zip extension.', 'stubli' ) + '</p>' ) : '' );
		}
		return ( '<section class="a-card" data-keep><h2>' + __( 'Yours to keep', 'stubli' ) ) + helpLink( 'moving-and-leaving/download', __( 'downloading everything', 'stubli' ) ) + ( '</h2><p class="muted">' + __( 'One zip with your photos and videos as they are on your site, your captions, journal, comments, guest book, Library and the people you follow. It opens offline in any browser.', 'stubli' ) + '</p>' ) + body +
			( kp.msg ? '<div class="a-notice" role="alert"><p>' + esc( kp.msg ) + '</p></div>' : '' ) + '</section>';
	}
	/* Move: out (this site is the old one) and in (this site is the new one). */
	var mv = { out: null, link: '', expires: '', inState: null, busy: false, msg: '', copied: false };
	// What couldn't be copied, by name, with a way to see it on the old site (0.85.0).
	function moveLeft( st ) {
		var l = st.left || []; if ( ! l.length ) { return ''; }
		var KIND = { photo: __( 'Photo post', 'stubli' ), journal: __( 'Journal entry', 'stubli' ), post: __( 'Post', 'stubli' ), follow: __( 'Someone you follow', 'stubli' ), thing: __( 'In your Library', 'stubli' ) };
		return '<ul class="a-mv-left">' + l.map( function ( x ) {
			var kind = KIND[ x.kind ] || KIND.post, name = esc( unent( x.name || kind ) ), small = [ x.name ? kind : '', x.date ].filter( Boolean ).join( ' · ' ) || ( x.url ? hostOf( x.url ) : '' );
			return '<li>' + ( /^https?:\/\//.test( x.url || '' ) ? '<a href="' + esc( x.url ) + '" target="_blank" rel="noopener">' + name + '</a>' : '<span>' + name + '</span>' ) + ( small ? '<small class="muted">' + esc( small ) + '</small>' : '' ) + '</li>';
		} ).join( '' ) + '</ul>' + ( st.skipped > l.length ? '<p class="a-help">' + _f( __( 'And %s more.', 'stubli' ), st.skipped - l.length ) + '</p>' : '' );
	}
	function moveProgress( st ) {
		if ( ! st || st.state === 'none' ) { return ''; }
		if ( st.state === 'moving' ) {
			return '<p class="a-ds-status" role="status">' + _f( __( 'Copying from %s… %s of %s', 'stubli' ), esc( hostOf( st.from ) ), st.done, st.total ) + '</p><div class="a-progress" aria-hidden="true"><span style="width:' + ( st.total ? Math.round( 100 * st.done / st.total ) : 5 ) + ( '%"></span></div><p class="a-help">' + __( 'Photos and videos arrive at full size, so this can take a while. Keep this screen open.', 'stubli' ) + '</p>' );
		}
		return '<p class="a-ds-status" role="status">' + icon( 'check', 16 ) + ( st.skipped ? ( st.skipped > 1 ? _f( __( 'Almost everything from %s is here. %s items couldn\'t be copied.', 'stubli' ), esc( hostOf( st.from ) ), st.skipped ) : _f( __( 'Almost everything from %s is here. One item couldn\'t be copied.', 'stubli' ), esc( hostOf( st.from ) ) ) ) : _f( __( 'Everything from %s is here.', 'stubli' ), esc( hostOf( st.from ) ) ) ) + ( st.novid ? ' ' + ( st.novid === 1 ? __( 'One video stayed behind, because your site can\'t take videos.', 'stubli' ) : _f( __( '%s videos stayed behind, because your site can\'t take videos.', 'stubli' ), st.novid ) ) : '' ) + '</p>' + moveLeft( st ) + '<p class="a-help">' + ( st.told ? __( 'Your old site now points here, and the people who follow you switch to this address within a few hours.', 'stubli' ) : __( 'Your old site couldn\'t be told about the move. Your followers can follow you here by your new address.', 'stubli' ) ) + '</p>';
	}
	function moveCard() {
		var o = mv.out || {}, out;
		if ( o.moved_to ) {
			out = '<p class="a-ds-status">' + icon( 'check', 16 ) + _f( __( 'This Stubli has moved to %s.', 'stubli' ), esc( hostOf( o.moved_to ) ) ) + ( '</p><p class="a-help">' + __( 'Your followers switch to the new address by themselves. You can keep this site as it is, or close it once they have.', 'stubli' ) + '</p>' );
		} else if ( mv.link ) {
			out = ( '<label class="a-label" for="a-mv-link">' + __( 'Your move link', 'stubli' ) + '</label><div class="a-inline" style="margin-top:0"><input id="a-mv-link" class="a-field" type="text" readonly value="' ) + esc( mv.link ) + '"><button type="button" class="a-btn quiet" data-mv-copy>' + ( mv.copied ? __( 'Copied', 'stubli' ) : __( 'Copy', 'stubli' ) ) + '</button></div>' +
				'<p class="a-help">' + _f( __( 'Paste it into your new Stubli, in its setup or under Profile → Settings → Move to another site. It works until %s. Keep it private: it lets the new site copy your photos, journal, guest book and people, including entries only you can see.', 'stubli' ), esc( mv.expires ) ) + ( '</p><button type="button" class="a-btn quiet" data-mv-stop>' + __( 'Stop this link', 'stubli' ) + '</button>' );
		} else {
			out = ( '<p class="muted">' + __( 'Moving to a new WordPress, for example your own server? Make a move link here and paste it into your new Stubli. It copies everything, and your followers come along.', 'stubli' ) + '</p><button type="button" class="a-btn quiet" data-mv-make' ) + ( mv.busy ? ' disabled' : '' ) + ( '>' + __( 'Make a move link', 'stubli' ) + '</button>' ) + ( o.has_link ? ( '<p class="a-help">' + __( 'A move link is already active. Making a new one stops the old one.', 'stubli' ) + '</p>' ) : '' );
		}
		var st = mv.inState, inn = moveProgress( st );
		if ( ! inn ) {
			inn = ( '<form class="a-inline" data-mv-in style="margin-top:0"><label class="sr" for="a-mv-in">' + __( 'Move link from your old Stubli', 'stubli' ) + '</label><input id="a-mv-in" class="a-field" type="text" inputmode="url" autocomplete="off" placeholder="' + esc( __( 'oldsite.com/?stubli_move=…', 'stubli' ) ) + '"><button type="submit" class="a-btn quiet"' ) + ( mv.busy ? ' disabled' : '' ) + ( '>' + __( 'Start', 'stubli' ) + '</button></form>' );
		}
		return ( '<section class="a-card" data-move><h2>' + __( 'Move to another site', 'stubli' ) ) + helpLink( 'moving-and-leaving/move', __( 'moving to another site', 'stubli' ) ) + '</h2>' + out +
			( '<p class="a-label" style="margin-top:18px">' + __( 'Moving here from another Stubli?', 'stubli' ) + '</p>' ) + inn +
			( mv.msg ? '<div class="a-notice" role="alert"><p>' + esc( mv.msg ) + '</p></div>' : '' ) + '</section>';
	}
	function redrawMove() { swap( '[data-move]', moveCard(), bindMove ); }
	function runMove( onUpdate ) {
		if ( mv.running ) { return; }
		mv.running = true;
		var go = function () {
			send( 'POST', 'move/in/step', {} ).then( function ( r ) {
				mv.inState = r; onUpdate();
				if ( r.state === 'moving' ) { return go(); }
				mv.running = false; feed.loaded = false; mine.loaded = false;
			}, function ( e ) { mv.running = false; mv.msg = e.message + ( ' ' + __( 'Tap Start again to carry on where it stopped.', 'stubli' ) ); mv.inState = null; onUpdate(); } );
		};
		go();
	}
	function startMove( link, onUpdate ) {
		mv.busy = true; mv.msg = ''; onUpdate();
		return send( 'POST', 'move/in', { link: link } ).then( function ( r ) { mv.busy = false; mv.inState = r; onUpdate(); runMove( onUpdate ); return r; }, function ( e ) { mv.busy = false; mv.msg = e.message; onUpdate(); throw e; } );
	}
	function bindMove() {
		var mk = $( '[data-mv-make]' );
		if ( mk ) { mk.addEventListener( 'click', function () { mv.busy = true; redrawMove(); send( 'POST', 'move/link', {} ).then( function ( r ) { mv.busy = false; mv.link = r.link; mv.expires = r.expires; mv.out = r; redrawMove(); var f = $( '#a-mv-link' ); if ( f ) { f.focus(); f.select(); } }, function ( e ) { mv.busy = false; mv.msg = e.message; redrawMove(); } ); } ); }
		var cp = $( '[data-mv-copy]' );
		if ( cp ) { cp.addEventListener( 'click', function () { var f = $( '#a-mv-link' ); f.select(); ( navigator.clipboard ? navigator.clipboard.writeText( mv.link ) : Promise.reject() ).catch( function () { try { document.execCommand( 'copy' ); } catch ( x ) {} } ); mv.copied = true; redrawMove(); } ); }
		var sp = $( '[data-mv-stop]' );
		if ( sp ) { sp.addEventListener( 'click', function () { send( 'DELETE', 'move/link', null ).then( function ( r ) { mv.link = ''; mv.copied = false; mv.out = r; redrawMove(); } ); } ); }
		var fi = $( '[data-mv-in]' );
		if ( fi ) { fi.addEventListener( 'submit', function ( e ) { e.preventDefault(); var v = $( '#a-mv-in' ).value.trim(); if ( ! v ) { return; } startMove( v, redrawMove ).catch( function () {} ); } ); }
	}
	function redrawKeep() { swap( '[data-keep]', keepCard(), bindKeep ); }
	function packArchive() {
		if ( kp.packing ) { return; }
		kp.packing = true;
		var go = function () {
			send( 'POST', 'archive/step', {} ).then( function ( r ) {
				kp.ar = r; if ( location.hash === '#more/download' ) { redrawKeep(); }
				if ( r.state === 'packing' ) { return go(); }
				kp.packing = false;
			}, function ( e ) { kp.packing = false; kp.msg = e.message; kp.ar = { state: 'none' }; if ( location.hash === '#more/download' ) { redrawKeep(); } } );
		};
		go();
	}
	function bindKeep() {
		var start = function () {
			kp.busy = true; kp.msg = ''; redrawKeep();
			send( 'POST', 'archive', {} ).then( function ( r ) { kp.busy = false; kp.ar = r; redrawKeep(); packArchive(); }, function ( e ) { kp.busy = false; kp.msg = e.message; redrawKeep(); } );
		};
		var s = $( '[data-keep-start]' ); if ( s ) { s.addEventListener( 'click', start ); }
		var n = $( '[data-keep-new]' ); if ( n ) { n.addEventListener( 'click', start ); }
	}

	/* ── Your posts: grid on You, edit and delete ── */
	var mine = { loaded: false, items: [], page: 1, more: false, total: 0, missing: 0, toast: null, colls: null, by: {} };
	function loadMine( reset ) {
		if ( reset ) { mine.page = 1; }
		return send( 'GET', 'mine?page=' + mine.page, null ).then( function ( r ) {
			mine.items = reset ? r.items : mine.items.concat( r.items );
			mine.more = r.more; mine.total = r.total; mine.missing = r.missing; mine.loaded = true; if ( r.shapes ) { mine.shapes = r.shapes; } if ( r.orders ) { mine.orders = r.orders; } if ( r.pins ) { mine.pins = r.pins; } if ( r.colls ) { mine.colls = r.colls; } if ( r.latest ) { mine.latest = r.latest; mine.all = r.all; } if ( reset ) { mine.by = {}; }
		}, function () { mine.loaded = true; } );
	}
	function mineSection() {
		if ( ! mine.loaded ) { return ( '<section class="a-card" data-mine><h2>' + __( 'Your posts', 'stubli' ) + '</h2><div class="a-mine-grid" aria-hidden="true"><span></span><span></span><span></span></div></section>' ); }
		if ( ! mine.items.length ) { return '<div data-mine hidden></div>'; }
		var firstMissing = mine.items.filter( function ( i ) { return i.missing; } )[ 0 ];
		return ( '<section class="a-card" data-mine><h2>' + __( 'Your posts', 'stubli' ) + '</h2><p class="muted">' + __( 'Tap a photo to change its caption, collection or descriptions, or to delete it.', 'stubli' ) + '</p>' ) +
			( '' ) + // Descriptions are optional (23 Oct): no reminders.
			'<div class="a-mine-grid">' + mine.items.map( function ( i ) {
				if ( i.kind === 'entry' ) { return entryTile( i ); }
				if ( i.kind === 'blog' ) { return blogTile( i ); }
				var label = ( i.title || ( i.video ? __( 'Video post', 'stubli' ) : __( 'Photo post', 'stubli' ) ) ) + ( i.video && i.count === 1 ? __( ', video', 'stubli' ) : '' ) + ( i.count > 1 ? _f( __( ', %s photos', 'stubli' ), i.count ) : '' ) + ( i.friends ? __( ', friends only', 'stubli' ) : '' );
				return '<a href="#edit/' + i.id + '" aria-label="' + esc( _f( __( 'Edit: %s', 'stubli' ), label ) ) + '">' + ( i.thumb ? '<img src="' + esc( i.thumb ) + '" alt="" loading="lazy"' + ( i.note ? ' class="is-noted"' : '' ) + '>' : '' ) +
					( i.count > 1 ? '<span class="a-mine-n" aria-hidden="true">' + i.count + '</span>' : i.video ? '<span class="a-mine-n" aria-hidden="true">' + icon( 'play', 12 ) + '</span>' : '' ) + ( i.friends ? ( '<span class="a-mine-friends" aria-hidden="true">' + __( 'Friends only', 'stubli' ) + '</span>' ) : '' ) + '</a>';
			} ).join( '' ) + '</div>' +
			( mine.more ? ( '<button type="button" class="a-btn quiet wide" data-mine-more style="margin-top:12px">' + __( 'Show more', 'stubli' ) + '</button>' ) : '' ) + '</section>';
	}
	function bindMine() {
		var m = $( '[data-mine-more]' );
		if ( m ) { m.addEventListener( 'click', function () { m.disabled = true; m.textContent = __( 'Loading…', 'stubli' ); mine.page++; loadMine( false ).then( function () { swap( '[data-mine]', mineSection(), bindMine ); } ); } ); }
	}
	function toast( text, undo ) {
		var old = document.querySelector( '.a-toast' ); if ( old ) { old.remove(); }
		var t = document.createElement( 'div' ); t.className = 'a-toast'; t.setAttribute( 'role', 'status' );
		t.innerHTML = '<span>' + esc( text ) + '</span>' + ( undo ? ( '<button type="button" class="a-text-btn">' + __( 'Undo', 'stubli' ) + '</button>' ) : '' );
		document.body.appendChild( t );
		if ( undo ) { t.querySelector( 'button' ).addEventListener( 'click', function () { t.remove(); undo(); } ); }
		setTimeout( function () { if ( t.isConnected ) { t.remove(); } }, undo ? 10000 : 4000 );
	}

	var ed = null;
	function viewEdit( id ) {
		if ( ed && ed.id === id && ed.d ) { return renderEdit(); }
		ed = { id: id, d: null, busy: false, error: '', sure: false, newCol: '', adding: false };
		root.innerHTML = ( '<header class="a-head"><a class="a-text-btn" href="#you">' + __( 'Close', 'stubli' ) + '</a><h1>' + __( 'Edit post', 'stubli' ) + '</h1><span></span></header><main class="a-compose" id="main"><div class="a-feed-skel" aria-hidden="true"><span style="height:200px"></span></div><p class="sr" role="status">' + __( 'Loading…', 'stubli' ) + '</p></main>' );
		send( 'GET', 'mine/' + id, null ).then( function ( d ) {
			if ( ! ed || ed.id !== id ) { return; }
			ed.d = d; ed.noteOn = !! d.note; ed.orig = d.photos.map( function ( ph ) { return ph.id; } ); ed.ratio = d.ratio || 'portrait'; renderEdit();
		}, function ( e ) {
			if ( location.hash === '#edit/' + id && e.code !== 'offline' && tmGone() ) { return; }
			root.innerHTML = ( '<header class="a-head"><a class="a-text-btn" href="#you">' + __( 'Close', 'stubli' ) + '</a><h1>' + __( 'Edit post', 'stubli' ) + '</h1><span></span></header><main class="a-compose" id="main"><div class="a-notice" role="alert"><p>' ) + esc( e.message ) + ( '</p><a class="a-btn quiet" href="#you">' + __( 'Back to your posts', 'stubli' ) + '</a></div></main>' );
		} );
	}
	/* A post's comments: answer each, or add your own (0.45.9). */
	var cm = null;
	function viewComments( id ) {
		if ( ! cm || cm.id !== id ) { cm = { id: id, d: null, top: '', open: {}, text: {}, msg: {}, edit: {}, etext: {}, del: {}, own: '', ownMsg: '', busy: false }; }
		if ( cm.d ) { return renderComments(); }
		root.innerHTML = '<header class="a-head"><a class="a-text-btn" href="' + esc( tmPrev() || '#post/' + id ) + '" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + '</a><h1>' + __( 'Comments', 'stubli' ) + '</h1><span></span></header><main class="a-compose" id="main"><div class="a-feed-skel" aria-hidden="true"><span style="height:120px"></span></div></main>';
		send( 'GET', 'mine/' + id + '/comments', null ).then( function ( d ) { if ( cm && cm.id === id ) { cm.d = d; renderComments(); } }, function ( e ) {
			if ( location.hash === '#comments/' + id && e.code !== 'offline' && tmGone() ) { return; }
			root.innerHTML = '<header class="a-head"><a class="a-text-btn" href="' + esc( tmPrev() || '#you' ) + '" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + '</a><h1>' + __( 'Comments', 'stubli' ) + '</h1><span></span></header><main class="a-compose" id="main"><div class="a-notice" role="alert"><p>' + esc( e.message ) + '</p></div></main>';
		} );
	}
	function renderComments() {
		var d = cm.d, p = d.post;
		var list = d.comments.length ? d.comments.map( function ( c ) {
			var mine = c.author.owner, k = c.id, box = '';
			if ( ! mine && ! c.parent ) {
				if ( cm.msg[ k ] && cm.msg[ k ].done ) { box = '<p class="a-help" role="status">' + esc( cm.msg[ k ].done ) + '</p>'; }
				else if ( c.replied ) { box = '<span class="muted small">' + __( 'You replied', 'stubli' ) + '</span>'; }
				else if ( ! cm.open[ k ] ) { box = '<button type="button" class="a-text-btn" data-cm-reply="' + k + '">' + __( 'Reply', 'stubli' ) + '</button>'; }
				else {
					box = '<div class="a-comment-box"><label class="sr" for="a-cr-' + k + '">' + esc( _f( /* translators: %s: the commenter's name */ __( 'Your reply to %s', 'stubli' ), unent( c.author.name ) ) ) + '</label><textarea id="a-cr-' + k + '" class="a-textarea" maxlength="1000" rows="3">' + esc( cm.text[ k ] || '' ) + '</textarea>' +
						'<div class="a-row"><button type="button" class="a-btn" data-cm-send="' + k + '"' + ( cm.busy ? ' disabled' : '' ) + '>' + __( 'Send', 'stubli' ) + '</button><button type="button" class="a-text-btn" data-cm-reply="' + k + '">' + __( 'Cancel', 'stubli' ) + '</button></div>' +
						( cm.msg[ k ] && cm.msg[ k ].err ? '<p class="a-help" role="alert">' + esc( cm.msg[ k ].err ) + '</p>' : '' ) + '</div>';
				}
			}
			// Your own comments: change the words, or delete them (0.45.10).
			var body = '<p class="a-cm-text">' + esc( c.text ) + '</p>';
			if ( mine ) {
				if ( cm.edit[ k ] ) {
					body = '<div class="a-comment-box"><label class="sr" for="a-ce-' + k + '">' + __( 'Your comment', 'stubli' ) + '</label><textarea id="a-ce-' + k + '" class="a-textarea" maxlength="1000" rows="3">' + esc( cm.etext[ k ] ) + '</textarea>' +
						'<div class="a-row"><button type="button" class="a-btn" data-cm-save="' + k + '"' + ( cm.busy ? ' disabled' : '' ) + '>' + __( 'Save', 'stubli' ) + '</button><button type="button" class="a-text-btn" data-cm-edit="' + k + '">' + __( 'Cancel', 'stubli' ) + '</button></div></div>';
				} else if ( cm.del[ k ] ) {
					box = '<div class="a-cm-sure"><p><strong>' + __( 'Delete this comment?', 'stubli' ) + '</strong> ' + ( c.parent ? __( 'It leaves your page, and their Stubli if it went there.', 'stubli' ) : __( 'It leaves your page.', 'stubli' ) ) + '</p><div class="a-row"><button type="button" class="a-btn a-danger" data-cm-del-yes="' + k + '"' + ( cm.busy ? ' disabled' : '' ) + '>' + __( 'Delete comment', 'stubli' ) + '</button><button type="button" class="a-text-btn" data-cm-del="' + k + '">' + __( 'Keep it', 'stubli' ) + '</button></div></div>';
				} else {
					box = '<span class="a-cm-acts"><button type="button" class="a-text-btn" data-cm-edit="' + k + '">' + __( 'Edit', 'stubli' ) + '</button><button type="button" class="a-text-btn a-danger-text" data-cm-del="' + k + '">' + __( 'Delete', 'stubli' ) + '</button></span>';
				}
				if ( cm.msg[ k ] && ( cm.msg[ k ].done || cm.msg[ k ].err ) ) { box += '<p class="a-help" role="' + ( cm.msg[ k ].err ? 'alert' : 'status' ) + '">' + esc( cm.msg[ k ].done || cm.msg[ k ].err ) + '</p>'; }
			}
			return '<li class="a-cm' + ( c.parent ? ' is-reply' : '' ) + '">' + face( c.author.avatar, c.author.name, 32 ) + '<div><p class="a-cm-meta"><strong>' + esc( unent( c.author.name ) ) + '</strong> <span class="muted">· ' + esc( gentle( c.date ) ) + ( c.edited ? ' · ' + __( 'Edited', 'stubli' ) : '' ) + '</span></p>' + body + box + '</div></li>';
		} ).join( '' ) : '';
		root.innerHTML = '<header class="a-head"><a class="a-text-btn" href="' + esc( tmPrev() || '#post/' + p.id ) + '" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + '</a><h1>' + __( 'Comments', 'stubli' ) + '</h1><span></span></header><main class="a-compose" id="main">' +
			'<a class="a-latest" href="' + esc( p.url ) + '">' + ( p.thumb ? '<img src="' + esc( p.thumb ) + '" alt="" width="44" height="44">' : '' ) + '<span><span class="a-latest-t">' + esc( p.title || __( 'Photo post', 'stubli' ) ) + '</span><span class="muted">' + __( 'See the post', 'stubli' ) + '</span></span>' + icon( 'chev', 18 ) + '</a>' +
			( cm.top ? '<p class="a-help" role="status" tabindex="-1" data-cm-top>' + esc( cm.top ) + '</p>' : '' ) + ( list ? '<ul class="a-cm-list">' + list + '</ul>' : '<p class="muted">' + __( 'No comments yet. You can write the first one.', 'stubli' ) + '</p>' ) +
			'<label class="a-label" for="a-cm-own">' + __( 'Add a comment', 'stubli' ) + '</label><textarea id="a-cm-own" class="a-textarea" maxlength="1000" rows="3">' + esc( cm.own ) + '</textarea>' +
			'<div class="a-actions"><button type="button" class="a-btn" data-cm-own' + ( cm.busy ? ' disabled' : '' ) + '>' + __( 'Post comment', 'stubli' ) + '</button></div>' +
			( cm.ownMsg ? '<p class="a-help" role="status">' + esc( cm.ownMsg ) + '</p>' : '' ) +
			'<p class="a-help">' + __( 'Your comment shows under the post on your page, with your picture.', 'stubli' ) + '</p></main>';
		$$( '[data-cm-reply]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { var k = b.dataset.cmReply; cm.open[ k ] = ! cm.open[ k ]; cm.msg[ k ] = null; renderComments(); var t = $( '#a-cr-' + k ); if ( t ) { t.focus(); } } ); } );
		$$( '.a-cm textarea' ).forEach( function ( t ) { t.addEventListener( 'input', function () { cm.text[ t.id.replace( 'a-cr-', '' ) ] = t.value; } ); } );
		var own = $( '#a-cm-own' ); own.addEventListener( 'input', function () { cm.own = own.value; } );
		var fail = function ( k ) { return function ( e ) { cm.busy = false; cm.msg[ k ] = { err: ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ) }; renderComments(); }; };
		var find = function ( k ) { var at = -1; cm.d.comments.forEach( function ( x, i ) { if ( String( x.id ) === String( k ) ) { at = i; } } ); return at; };
		$$( '[data-cm-edit]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var k = b.dataset.cmEdit, at = find( k ); cm.edit[ k ] = ! cm.edit[ k ]; cm.del[ k ] = false; cm.msg[ k ] = null;
			if ( cm.edit[ k ] && at > -1 ) { cm.etext[ k ] = cm.d.comments[ at ].text; }
			renderComments(); var t = $( '#a-ce-' + k ); if ( t ) { t.focus(); } else { var e = $( '[data-cm-edit="' + k + '"]' ); if ( e ) { e.focus(); } }
		} ); } );
		$$( '[id^="a-ce-"]' ).forEach( function ( t ) { t.addEventListener( 'input', function () { cm.etext[ t.id.replace( 'a-ce-', '' ) ] = t.value; } ); } );
		$$( '[data-cm-save]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var k = b.dataset.cmSave, v = ( cm.etext[ k ] || '' ).trim();
			if ( ! v ) { cm.msg[ k ] = { err: __( 'Write a few words first, or delete the comment instead.', 'stubli' ) }; renderComments(); return; }
			cm.busy = true; b.disabled = true;
			send( 'POST', 'comments/' + k + '/own', { text: v } ).then( function ( res ) {
				cm.busy = false; cm.edit[ k ] = false; var at = find( k );
				if ( at > -1 && res.comment ) { cm.d.comments[ at ] = res.comment; }
				cm.msg[ k ] = { done: res.status === 'sent' ? __( 'Saved. Their Stubli has the new words too.', 'stubli' ) : res.status === 'local' ? __( 'Saved.', 'stubli' ) : __( 'Saved on your page. Their Stubli didn\'t answer yet; we\'ll keep trying.', 'stubli' ) };
				renderComments();
			}, fail( k ) );
		} ); } );
		$$( '[data-cm-del]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var k = b.dataset.cmDel; cm.del[ k ] = ! cm.del[ k ]; cm.msg[ k ] = null; renderComments();
			var f = $( cm.del[ k ] ? '[data-cm-del-yes="' + k + '"]' : '[data-cm-del="' + k + '"]' ); if ( f ) { f.focus(); }
		} ); } );
		$$( '[data-cm-del-yes]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var k = b.dataset.cmDelYes; cm.busy = true; b.disabled = true;
			send( 'DELETE', 'comments/' + k + '/own', null ).then( function () {
				cm.busy = false; cm.del[ k ] = false; var at = find( k );
				if ( at > -1 ) { var gone = cm.d.comments[ at ]; cm.d.comments.splice( at, 1 ); cm.d.comments.forEach( function ( x ) { if ( gone.parent && String( x.id ) === String( gone.parent ) ) { x.replied = cm.d.comments.some( function ( y ) { return String( y.parent ) === String( x.id ) && y.author.owner; } ); } } ); }
				cm.top = __( 'Comment deleted. It\'s off your page.', 'stubli' ); renderComments(); var tp = $( '[data-cm-top]' ); if ( tp ) { tp.focus(); }
			}, fail( k ) );
		} ); } );
		$$( '[data-cm-send]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				var k = b.dataset.cmSend, v = ( cm.text[ k ] || '' ).trim();
				if ( ! v ) { cm.msg[ k ] = { err: __( 'Write a few words first.', 'stubli' ) }; renderComments(); return; }
				cm.busy = true; b.disabled = true;
				send( 'POST', 'comments/' + k + '/reply', { text: v } ).then( function ( res ) {
					cm.busy = false; cm.open[ k ] = false; cm.text[ k ] = '';
					cm.msg[ k ] = { done: res.status === 'sent' ? __( 'Replied. It\'s under their comment on your page, and on its way to their Stubli.', 'stubli' ) : res.status === 'local' ? __( 'Replied. It\'s under their comment on your page.', 'stubli' ) : __( 'Replied. It\'s under their comment on your page. Their Stubli didn\'t answer yet; we\'ll keep trying.', 'stubli' ) };
					var at = -1; cm.d.comments.forEach( function ( x, i ) { if ( String( x.id ) === String( k ) ) { x.replied = true; at = i; } } );
					if ( at > -1 && res.comment ) { cm.d.comments.splice( at + 1, 0, res.comment ); }
					renderComments();
				}, function ( e ) { cm.busy = false; cm.msg[ k ] = { err: ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ) }; renderComments(); } );
			} );
		} );
		$( '[data-cm-own]' ).addEventListener( 'click', function () {
			var v = cm.own.trim();
			if ( ! v ) { cm.ownMsg = __( 'Write a few words first.', 'stubli' ); renderComments(); $( '#a-cm-own' ).focus(); return; }
			cm.busy = true; renderComments();
			send( 'POST', 'mine/' + cm.id + '/comments', { text: v } ).then( function ( res ) {
				cm.busy = false; cm.own = ''; cm.ownMsg = __( 'Posted. It\'s under the post on your page.', 'stubli' );
				if ( res.comment ) { cm.d.comments.push( res.comment ); }
				renderComments();
			}, function ( e ) { cm.busy = false; cm.ownMsg = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); renderComments(); } );
		} );
	}
	/* Who can see a post: Everyone or Friends (design Q44). */
	function audienceChips( on, attr ) {
		var friends = on === 'friends';
		return '<h2 class="a-label" id="a-aud-' + attr + ( '">' + __( 'Who can see it', 'stubli' ) ) + helpLink( 'friends-and-privacy/friends-only', __( 'who can see a post', 'stubli' ) ) + '</h2><div class="a-chips" role="radiogroup" aria-labelledby="a-aud-' + attr + '">' +
			'<button type="button" class="a-chip" role="radio" aria-checked="' + ! friends + '" data-' + attr + '="everyone">' + ( ! friends ? icon( 'check', 16 ) : '' ) + ( __( 'Everyone', 'stubli' ) + '</button>' ) +
			'<button type="button" class="a-chip" role="radio" aria-checked="' + friends + '" data-' + attr + '="friends">' + ( friends ? icon( 'check', 16 ) : '' ) + ( __( 'Friends only', 'stubli' ) + '</button></div>' ) +
			'<p class="a-help">' + ( friends ? ( B.friends ? ( B.friends === 1 ? __( 'Only the friend you chose sees it, in their own Stubli. It isn\'t on your public page.', 'stubli' ) : _f( __( 'Only the %s friends you chose see it, in their own Stubli. It isn\'t on your public page.', 'stubli' ), B.friends ) ) : __( 'You haven\'t chosen any friends yet. Choose them in Following, with ⋯ next to a name; until then, nobody else sees this post.', 'stubli' ) ) : __( 'On your page and in your followers\' feeds.', 'stubli' ) ) + '</p>';
	}
	function renderEdit() {
		var d = ed.d, cols = ( B.collections || [] ).slice();
		if ( d.collection && cols.indexOf( d.collection ) < 0 ) { cols.push( d.collection ); }
		var missing = d.photos.filter( function ( p ) { return ! p.alt.trim(); } ).length;
		root.innerHTML = ( '<header class="a-head"><a class="a-text-btn" href="#you">' + __( 'Close', 'stubli' ) + '</a><h1>' + __( 'Edit post', 'stubli' ) + '</h1><button type="button" class="a-btn" data-ed-save' ) + ( ed.busy ? ' disabled' : '' ) + '>' + ( ed.busy ? __( 'Saving…', 'stubli' ) : __( 'Save', 'stubli' ) ) + '</button></header>' +
			'<main class="a-compose" id="main">' +
			( '<h2 class="a-label" id="a-ed-desc">' + ( d.photos.length > 1 ? __( 'Photos', 'stubli' ) : __( 'Photo', 'stubli' ) ) + '</h2>' ) +
			( d.photos.length > 1 ? '<p class="a-help" style="margin:-4px 0 10px">' + __( 'The first photo is the cover: it shows on your page and in your followers\' feeds. Change the order with the arrows. Descriptions are optional.', 'stubli' ) + '</p>' : '' ) +
			d.photos.map( function ( ph, i ) {
				var n = d.photos.length, kind = ph.video ? 'video' : 'photo';
				return '<div class="a-alt a-ed-ph"><span class="a-ed-thumb"><img src="' + esc( ph.nu ? ph.thumb : ph.src ) + '" alt="">' + ( n > 1 && i === 0 ? '<span class="a-ed-cover">' + __( 'Cover', 'stubli' ) + '</span>' : ( ph.nu ? '<span class="a-ed-cover a-ed-new">' + _x( 'New', 'photo', 'stubli' ) + '</span>' : '' ) ) + '</span>' +
					'<span class="a-ed-ph-main"><label class="sr" for="a-ed-alt-' + i + '">' + _f( __( 'Description of photo %s', 'stubli' ), i + 1 ) + '</label><input id="a-ed-alt-' + i + '" class="a-field" data-ed-alt="' + i + '" maxlength="300" placeholder="' + esc( ph.video ? _f( __( 'Video %s: what happens in it?', 'stubli' ), i + 1 ) : _f( __( 'Photo %s: what\'s in it?', 'stubli' ), i + 1 ) ) + '" value="' + esc( ph.alt ) + '"></span>' +
					'<span class="a-ed-ph-tools"><span class="a-ed-ph-acts">' +
						( n > 1 && i > 0 ? '<button type="button" class="a-text-btn" data-ed-cover="' + i + '">' + __( 'Make cover', 'stubli' ) + '</button>' : '' ) +
						'<label class="a-text-btn">' + __( 'Replace', 'stubli' ) + '<input class="a-file" type="file" accept="' + pickAccept() + '" data-ed-rep="' + i + '" aria-label="' + esc( kind === 'video' ? _f( __( 'Replace video %s', 'stubli' ), i + 1 ) : _f( __( 'Replace photo %s', 'stubli' ), i + 1 ) ) + '"></label>' +
						( n > 1 ? '<button type="button" class="a-text-btn" data-ed-rm="' + i + '" aria-label="' + esc( kind === 'video' ? _f( __( 'Remove video %s', 'stubli' ), i + 1 ) : _f( __( 'Remove photo %s', 'stubli' ), i + 1 ) ) + '">' + __( 'Remove', 'stubli' ) + '</button>' : '' ) +
					'</span>' +
					( n > 1 ? '<button type="button" class="a-icon-btn" data-ed-mv="' + i + '" data-dir="-1"' + ( i === 0 ? ' disabled' : '' ) + ' aria-label="' + esc( _f( __( 'Move photo %s earlier', 'stubli' ), i + 1 ) ) + '">' + icon( 'up', 18 ) + '</button>' +
						'<button type="button" class="a-icon-btn" data-ed-mv="' + i + '" data-dir="1"' + ( i === n - 1 ? ' disabled' : '' ) + ' aria-label="' + esc( _f( __( 'Move photo %s later', 'stubli' ), i + 1 ) ) + '">' + icon( 'down', 18 ) + '</button>' : '' ) +
					'</span></div>';
			} ).join( '' ) +
			( d.photos.length < B.maxPhotos ? '<label class="a-btn quiet a-ed-add">' + icon( 'plus', 18 ) + ( ( B.videoTypes || [] ).length ? __( 'Add photos or videos', 'stubli' ) : __( 'Add photos', 'stubli' ) ) + '<input class="a-file" type="file" accept="' + pickAccept() + '" multiple data-ed-add></label>' : '' ) +
			( ed.loading ? '<p class="muted" role="status">' + __( 'Opening your video…', 'stubli' ) + '</p>' : '' ) +
			( d.photos.some( function ( ph ) { return ph.nu && ! ph.video; } ) ? '<h2 class="a-label" id="a-ed-shape">' + __( 'Shape for new photos', 'stubli' ) + '</h2><div class="a-ratios" role="radiogroup" aria-labelledby="a-ed-shape">' + Object.keys( RATIOS ).map( function ( k ) {
				var lab = { portrait: __( 'Portrait', 'stubli' ), tall: __( 'Tall', 'stubli' ), square: __( 'Square', 'stubli' ), landscape: __( 'Landscape', 'stubli' ) };
				return '<button type="button" class="a-chip" role="radio" data-ed-ratio="' + k + '" aria-checked="' + ( ed.ratio === k ) + '">' + icon( k, 16 ) + '<span class="a-shape-t">' + lab[ k ] + '<small>' + RATIO_TEXT[ k ] + '</small></span>' + '</button>';
			} ).join( '' ) + '</div><p class="a-help">' + __( 'New photos are cropped to this shape, from the middle. The photos already in the post stay as they are.', 'stubli' ) + '</p>' : '' ) +
			( ed.orig.some( function ( id ) { return ! d.photos.some( function ( ph ) { return ph.id === id; } ); } ) ? '<p class="a-help">' + __( 'Photos you take out are deleted from your site when you tap Save. You can undo straight after.', 'stubli' ) + '</p>' : '' ) +
			( ed.photoMsg ? '<div class="a-notice calm" role="alert"><p>' + esc( ed.photoMsg ) + '</p></div>' : '' ) +
			( '<label class="a-label" for="a-ed-cap">' + __( 'Caption', 'stubli' ) + '</label><textarea id="a-ed-cap" class="a-textarea" maxlength="' ) + B.maxCaption + '">' + esc( d.caption ) + '</textarea>' +
			'<p class="a-count" data-ed-count' + ( d.caption.length < B.maxCaption - 200 ? ' hidden' : '' ) + '>' + d.caption.length + ' / ' + B.maxCaption + '</p>' +
			( '<h2 class="a-label" id="a-ed-col">' + __( 'Collection', 'stubli' ) + '</h2><div class="a-chips" role="radiogroup" aria-labelledby="a-ed-col">' ) +
			'<button type="button" class="a-chip" role="radio" aria-checked="' + ( ! ed.adding && ! d.collection ) + '" data-ed-col="">' + ( ! ed.adding && ! d.collection ? icon( 'check', 16 ) : '' ) + ( __( 'None', 'stubli' ) + '</button>' ) +
			cols.map( function ( c ) { var on = ! ed.adding && d.collection === c; return '<button type="button" class="a-chip" role="radio" aria-checked="' + on + '" data-ed-col="' + esc( c ) + '">' + ( on ? icon( 'check', 16 ) : '' ) + esc( c ) + '</button>'; } ).join( '' ) +
			( cols.length < MAX_TABS || ed.adding ? '<button type="button" class="a-chip" role="radio" aria-checked="' + ed.adding + '" data-ed-col-new>' + ( ed.adding ? icon( 'check', 16 ) : '' ) + __( '+ New', 'stubli' ) + '</button>' : '' ) + '</div>' +
			( ed.adding ? ( '<div class="a-inline"><label class="sr" for="a-ed-newcol">' + __( 'New collection name', 'stubli' ) + '</label><input id="a-ed-newcol" class="a-field" maxlength="40" placeholder="' + esc( __( 'e.g. Hikes', 'stubli' ) ) + '" value="' ) + esc( ed.newCol ) + '"></div><p class="a-help">' + __( 'Up to 10 characters; an emoji counts as one.', 'stubli' ) + '</p>' : '' ) +
			audienceChips( d.audience, 'ed-aud' ) +
			( '<label class="a-check"><span><strong>' + __( 'Content note', 'stubli' ) + '</strong><span class="muted small">' + __( 'The photo stays softly blurred until someone chooses to see it.', 'stubli' ) + '</span></span><input type="checkbox" data-ed-note' ) + ( ed.noteOn ? ' checked' : '' ) + '></label>' +
			( ed.noteOn ? ( '<div class="a-inline"><label class="sr" for="a-ed-notetext">' + __( 'Content note', 'stubli' ) + '</label><input id="a-ed-notetext" class="a-field" maxlength="' ) + B.maxNote + '" placeholder="e.g. Flashing lights" value="' + esc( d.note ) + '"></div>' : '' ) +
			( ed.error ? '<div class="a-notice" role="alert"><p>' + esc( ed.error ) + '</p></div>' : '' ) +
			( '<p class="a-help" style="margin-top:16px">' + __( 'Changes reach your followers\' feeds the next time their Stubli checks for news, usually within 15 minutes.', 'stubli' ) + '</p>' ) +
			'<p style="margin:16px 0"><a href="' + esc( d.url ) + ( '">' + __( 'See the post', 'stubli' ) + '</a> · <a href="#comments/' ) + ed.id + ( '">' + __( 'Comments', 'stubli' ) + '</a></p>' ) +
			'<section class="a-ed-delete">' + ( ed.sure ?
				( '<p><strong>' + __( 'Delete this post?', 'stubli' ) + '</strong> ' + __( 'It leaves your page, and your followers\' feeds the next time they check. You can undo right after.', 'stubli' ) + '</p><div class="a-actions"><button type="button" class="a-btn a-danger" data-ed-del-yes>' + __( 'Delete post', 'stubli' ) + '</button><button type="button" class="a-btn quiet" data-ed-del-no>' + __( 'Keep it', 'stubli' ) + '</button></div>' ) :
				( '<button type="button" class="a-text-btn a-danger-text" data-ed-del>' + __( 'Delete post…', 'stubli' ) + '</button>' ) ) + '</section>' +
			'</main>';
		bindEdit();
	}
	function bindEdit() {
		var d = ed.d;
		$$( '[data-ed-alt]' ).forEach( function ( inp ) { inp.addEventListener( 'input', function () { d.photos[ +inp.dataset.edAlt ].alt = inp.value; } ); } );
		$$( '[data-ed-mv]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { var i = +b.dataset.edMv, j = i + ( +b.dataset.dir ); var t = d.photos[ i ]; d.photos[ i ] = d.photos[ j ]; d.photos[ j ] = t; ed.moved = true; renderEdit(); var f = $( '[data-ed-mv="' + j + '"][data-dir="' + b.dataset.dir + '"]' ) || $( '[data-ed-mv="' + j + '"]' ); if ( f && ! f.disabled ) { f.focus(); } } ); } );
		var edFiles = function ( list, at ) {
			var files = Array.prototype.slice.call( list || [] ), room = B.maxPhotos - d.photos.length + ( at == null ? 0 : 1 );
			ed.photoMsg = '';
			if ( files.length > room ) { ed.photoMsg = _f( __( 'A post holds up to %s photos, so only the first %s were added.', 'stubli' ), B.maxPhotos, room ); files = files.slice( 0, room ); }
			prepFiles( files, function () { ed.loading = true; renderEdit(); } ).then( function ( r ) {
				ed.loading = false;
				r.got.forEach( function ( g ) { g.nu = true; } );
				if ( at == null ) { Array.prototype.push.apply( d.photos, r.got ); } else if ( r.got.length ) { d.photos.splice( at, 1, r.got[ 0 ] ); }
				if ( r.notes.length ) { ed.photoMsg = ( ed.photoMsg ? ed.photoMsg + ' ' : '' ) + r.notes.join( ' ' ); }
				renderEdit();
				if ( r.got.length ) { toast( at == null ? __( 'Added. Tap Save to keep it.', 'stubli' ) : __( 'Replaced. Tap Save to keep it.', 'stubli' ) ); }
			} );
		};
		$$( '[data-ed-rep]' ).forEach( function ( inp ) { inp.addEventListener( 'change', function () { edFiles( inp.files, +inp.dataset.edRep ); } ); } );
		var add = $( '[data-ed-add]' ); if ( add ) { add.addEventListener( 'change', function () { edFiles( add.files, null ); } ); }
		$$( '[data-ed-rm]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { var i = +b.dataset.edRm; d.photos.splice( i, 1 ); renderEdit(); var f = $( '[data-ed-alt="' + Math.min( i, d.photos.length - 1 ) + '"]' ); if ( f ) { f.focus(); } toast( __( 'Taken out. Tap Save to keep the change.', 'stubli' ) ); } ); } );
		$$( '[data-ed-ratio]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { ed.ratio = b.dataset.edRatio; renderEdit(); $( '[data-ed-ratio="' + ed.ratio + '"]' ).focus(); } ); } );
		$$( '[data-ed-cover]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { var i = +b.dataset.edCover; d.photos.unshift( d.photos.splice( i, 1 )[ 0 ] ); ed.moved = true; renderEdit(); toast( __( 'That\'s the cover now. Tap Save to keep it.', 'stubli' ) ); } ); } );
		var cap = $( '#a-ed-cap' ), cnt = $( '[data-ed-count]' );
		cap.addEventListener( 'input', function () { d.caption = cap.value; cnt.textContent = cap.value.length + ' / ' + B.maxCaption; cnt.hidden = cap.value.length < B.maxCaption - 200; } );
		$$( '[data-ed-col]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { d.collection = b.dataset.edCol; ed.adding = false; renderEdit(); } ); } );
		var edNew = $( '[data-ed-col-new]' ); if ( edNew ) { edNew.addEventListener( 'click', function () { ed.adding = true; renderEdit(); $( '#a-ed-newcol' ).focus(); } ); }
		var nc = $( '#a-ed-newcol' ); if ( nc ) { nc.addEventListener( 'input', function () { var c = chars( nc.value, TAB_CHARS ); if ( c !== nc.value ) { nc.value = c; } ed.newCol = c; } ); }
		$$( '[data-ed-aud]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { d.audience = b.dataset.edAud; renderEdit(); $( '[data-ed-aud="' + d.audience + '"]' ).focus(); } ); } );
		$( '[data-ed-note]' ).addEventListener( 'change', function ( e ) { ed.noteOn = e.target.checked; renderEdit(); if ( ed.noteOn ) { $( '#a-ed-notetext' ).focus(); } } );
		var nt = $( '#a-ed-notetext' ); if ( nt ) { nt.addEventListener( 'input', function () { d.note = nt.value; } ); }
		$( '[data-ed-save]' ).addEventListener( 'click', function () {
			var alts = {}; d.photos.forEach( function ( p ) { if ( ! p.nu ) { alts[ p.id ] = p.alt; } } );
			var col = ed.adding ? ed.newCol.trim() : d.collection;
			if ( ed.adding && ! col ) { ed.error = __( 'Give the new collection a name, or choose one above.', 'stubli' ); renderEdit(); return; }
			if ( ed.noteOn && ! d.note.trim() ) { ed.error = __( 'Write a short content note, like "Flashing lights", or turn it off.', 'stubli' ); renderEdit(); return; }
			ed.busy = true; ed.error = ''; renderEdit();
			var news = d.photos.filter( function ( ph ) { return ph.nu; } ), orig = ed.orig.slice(), id = ed.id;
			var body = { caption: d.caption, collection: col, note: ed.noteOn ? d.note : '', alts: alts, audience: d.audience || 'everyone', order: d.photos.map( function ( ph ) { return ph.nu ? 'new' + news.indexOf( ph ) : ph.id; } ) };
			var total = 0;
			var req = ! news.length ? send( 'POST', 'mine/' + id, body ) : Promise.all( news.map( function ( ph ) {
				return ( ph.video ? stripLocation( ph.file ) : cropped( ph.file, ed.ratio ) ).then( function ( b ) { total += b.size + ( ph.video ? ph.poster.size : 0 ); return b; } );
			} ) ).then( function ( blobs ) {
				if ( B.maxPost && total > B.maxPost ) { return Promise.reject( { message: _f( __( 'Together these are %s, and your host accepts up to %s at once. Add the videos one at a time, or choose a shorter clip.', 'stubli' ), fmtMB( total ), fmtMB( B.maxPost ) ) } ); }
				var nfiles = news.length + news.filter( function ( ph ) { return ph.video; } ).length;
				if ( B.maxFiles && nfiles > B.maxFiles ) { return Promise.reject( { message: tooManyFiles( nfiles ) } ); }
				var fd = new FormData();
				blobs.forEach( function ( b, i ) {
					var ph = news[ i ];
					if ( ph.video ) {
						fd.append( 'photos[]', b, 'video-' + ( i + 1 ) + ( /quicktime/.test( b.type ) || /\.mov$/i.test( ph.file.name ) ? '.mov' : '.mp4' ) );
						fd.append( 'posters[' + i + ']', ph.poster, 'video-' + ( i + 1 ) + '-cover.jpg' );
					} else {
						fd.append( 'photos[]', b, 'photo-' + ( i + 1 ) + '.jpg' );
					}
					fd.append( 'new_alts[]', ( ph.alt || '' ).trim() );
				} );
				fd.append( 'data', JSON.stringify( body ) );
				return send( 'POST', 'mine/' + id, fd );
			} );
			req.then( function ( r ) {
				if ( col && ( B.collections || [] ).indexOf( col ) < 0 ) { ( B.collections = B.collections || [] ).push( col ); }
				var now = ( r && r.photos || [] ).map( function ( ph ) { return ph.id; } );
				var gone = orig.some( function ( x ) { return now.indexOf( x ) < 0; } );
				// Back to where Edit was opened (your post, drawn afresh, or You).
				ed = null; mine.loaded = false; op.id = 0; navExit( /^edit\/\d+$/, '' );
				// Photos taken out stay on the site for a few minutes, so Undo can put them back.
				toast( __( 'Saved.', 'stubli' ), gone ? function () {
					send( 'POST', 'mine/' + id, { order: orig } ).then( function () { mine.loaded = false; if ( location.hash === '#you' ) { route(); } toast( __( 'The photos are back as they were.', 'stubli' ) ); }, function ( e ) { toast( e.message ); } );
				} : null );
			}, function ( e ) { ed.busy = false; ed.error = e.message; renderEdit(); } );
		} );
		var del = $( '[data-ed-del]' ); if ( del ) { del.addEventListener( 'click', function () { ed.sure = true; renderEdit(); $( '[data-ed-del-no]' ).focus(); } ); }
		var no = $( '[data-ed-del-no]' ); if ( no ) { no.addEventListener( 'click', function () { ed.sure = false; renderEdit(); $( '[data-ed-del]' ).focus(); } ); }
		var yes = $( '[data-ed-del-yes]' );
		if ( yes ) {
			yes.addEventListener( 'click', function () {
				var id = ed.id; yes.disabled = true; yes.textContent = __( 'Deleting…', 'stubli' );
				send( 'DELETE', 'mine/' + id, null ).then( function () {
					ed = null; mine.loaded = false; feed.loaded = false; op.id = 0; navExit( /^(edit|post)\/\d+$/, '#you' );
					toast( __( 'Post deleted.', 'stubli' ), function () {
						undelete( id );
					} );
				}, function ( e ) { ed.error = e.message; ed.sure = false; renderEdit(); } );
			} );
		}
	}

	/* ── Daily summary: phone notifications (installed app) with email as the fallback ── */
	var ds = { loaded: false, info: null, on: false, busy: false, msg: '', ep: '' };
	function pushSupported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
	function iosNeedsInstall() { return plat().ios && ! isStandalone(); }
	function keyBytes( b64 ) { var s = atob( b64.replace( /-/g, '+' ).replace( /_/g, '/' ) + '==='.slice( ( b64.length + 3 ) % 4 ) ), u = new Uint8Array( s.length ); for ( var i = 0; i < s.length; i++ ) { u[ i ] = s.charCodeAt( i ); } return u; }
	function loadSummary() {
		var subP = pushSupported() ? navigator.serviceWorker.getRegistration( B.swScope ).then( function ( r ) { return r ? r.pushManager.getSubscription() : null; } ).catch( function () { return null; } ) : Promise.resolve( null );
		return subP.then( function ( sub ) {
			ds.ep = sub ? sub.endpoint : '';
			return send( 'GET', 'push' + ( ds.ep ? '?endpoint=' + encodeURIComponent( ds.ep ) : '' ), null ).then( function ( info ) { ds.info = info; ds.on = !! sub; ds.loaded = true; } );
		} ).then( null, function () { ds.loaded = true; } );
	}
	function enablePush() {
		if ( ! pushSupported() ) { return Promise.reject( { message: __( 'This browser can\'t show notifications.', 'stubli' ) } ); }
		return Notification.requestPermission().then( function ( p ) {
			if ( p !== 'granted' ) { return Promise.reject( { message: __( 'Notifications are turned off for Stubli. You can allow them in your phone\'s settings, or use email below.', 'stubli' ) } ); }
			return navigator.serviceWorker.register( B.sw, { scope: B.swScope } );
		} ).then( function () { return navigator.serviceWorker.ready; } ).then( function ( reg ) {
			return ( ds.info && ds.info.key ? Promise.resolve( ds.info ) : send( 'GET', 'push', null ) ).then( function ( info ) {
				ds.info = info;
				return reg.pushManager.subscribe( { userVisibleOnly: true, applicationServerKey: keyBytes( info.key ) } );
			} );
		} ).then( function ( sub ) {
			var j = sub.toJSON();
			store.set( 'stubli-push-endpoint', j.endpoint );
			ds.ep = j.endpoint;
			return send( 'POST', 'push', { endpoint: j.endpoint, keys: j.keys, device: device() } );
		} ).then( function () { ds.on = true; return send( 'GET', 'push?endpoint=' + encodeURIComponent( ds.ep ), null ).then( function ( info ) { ds.info = info; }, function () {} ); } );
	}
	function disablePush() {
		var known = store.get( 'stubli-push-endpoint' );
		return navigator.serviceWorker.getRegistration( B.swScope ).then( function ( r ) { return r ? r.pushManager.getSubscription() : null; } ).catch( function () { return null; } ).then( function ( sub ) {
			var ep = sub ? sub.endpoint : known;
			return ( sub ? sub.unsubscribe() : Promise.resolve() ).then( function () { return ep ? send( 'DELETE', 'push?endpoint=' + encodeURIComponent( ep ), null ) : null; } );
		} ).then( function () { store.del( 'stubli-push-endpoint' ); ds.on = false; } );
	}
	function timeOptions( cur ) {
		var t = [], h; for ( h = 6; h <= 22; h++ ) { t.push( ( h < 10 ? '0' : '' ) + h + ':00' ); }
		if ( cur && t.indexOf( cur ) < 0 ) { t.push( cur ); t.sort(); }
		return t.map( function ( x ) { return '<option' + ( x === cur ? ' selected' : '' ) + '>' + x + '</option>'; } ).join( '' );
	}
	function summaryCard() {
		if ( ! ds.loaded || ! ds.info ) { return ( '<section class="a-card" data-summary><h2>' + __( 'Daily summary', 'stubli' ) + '</h2><p class="muted">' + __( 'Loading…', 'stubli' ) + '</p></section>' ); }
		var i = ds.info, phone;
		if ( iosNeedsInstall() ) {
			phone = ( '<p class="a-help">' + _f( __( 'On an %s, notifications need Stubli on your Home Screen.', 'stubli' ), plat().os ) + ' ' + howToAdd() + ' ' + __( 'Then open Stubli from there to turn this on.', 'stubli' ) + '</p>' );
		} else if ( ! pushSupported() ) {
			phone = ( '<p class="a-help">' + __( 'This browser can\'t show notifications. Email below works everywhere.', 'stubli' ) + '</p>' );
		} else {
			phone = '<p class="a-ds-status">' + icon( ds.on ? 'check' : 'news', 16 ) + ( ds.on ? __( 'On for this phone', 'stubli' ) : __( 'Off for this phone', 'stubli' ) ) + '</p><div class="a-actions">' +
				( ds.on ? '<button type="button" class="a-btn quiet" data-ds-test' + ( ds.busy ? ' disabled' : '' ) + ( '>' + __( 'Send a test', 'stubli' ) + '</button><button type="button" class="a-text-btn" data-ds-off' ) + ( ds.busy ? ' disabled' : '' ) + ( '>' + __( 'Turn off', 'stubli' ) + '</button>' ) :
					'<button type="button" class="a-btn" data-ds-on' + ( ds.busy ? ' disabled' : '' ) + '>' + ( ds.busy ? __( 'Asking your phone…', 'stubli' ) : __( 'Send it to this phone', 'stubli' ) ) + '</button>' ) + '</div>' +
				// Said plainly (0.67.1, audit B5): with notifications on, letters and Library requests come as they arrive.
				( ds.on ? '<label class="a-check"><span><strong>' + __( 'Letters on this phone', 'stubli' ) + '</strong><span class="muted small">' + __( 'A notification for each letter, as it arrives.', 'stubli' ) + '</span></span><input type="checkbox" data-ds-letters' + ( ! ds.info || ds.info.letters !== false ? ' checked' : '' ) + '></label>' +
					// Comments from your people as they come (0.73.0), with their own switch like letters.
					'<label class="a-check"><span><strong>' + __( 'Comments on this phone', 'stubli' ) + '</strong><span class="muted small">' + __( 'A notification when someone you follow comments or signs your guest book.', 'stubli' ) + '</span></span><input type="checkbox" data-ds-comments' + ( ! ds.info || ds.info.comments !== false ? ' checked' : '' ) + '></label>' +
					'<p class="muted small">' + __( 'Library requests and answers also arrive as they come.', 'stubli' ) + '</p>' : '' );
		}
		return ( '<section class="a-card" data-summary><h2>' + __( 'Daily summary', 'stubli' ) ) + helpLink( 'reading-and-following/daily-summary', __( 'the daily summary', 'stubli' ) ) + ( '</h2><p class="muted">' + __( 'Once a day, at the time you pick, for new posts from your people. Comments and letters from people you follow arrive as they are written. Never one per post.', 'stubli' ) + '</p>' ) +
			( '<label class="a-label" for="a-ds-time" style="margin-top:4px">' + __( 'Time', 'stubli' ) + '</label><select id="a-ds-time" class="a-field a-su-select" data-ds-time>' ) + timeOptions( i.time ) + '</select>' +
			( '<p class="a-label">' + __( 'On your phone', 'stubli' ) + '</p>' ) + phone +
			( '<label class="a-check"><span><strong>' + __( 'Also by email', 'stubli' ) + '</strong><span class="muted small">' + _f( __( 'To %s. Handy if notifications don\'t reach you.', 'stubli' ), esc( i.address ) ) ) + '</span></span><input type="checkbox" data-ds-email' + ( i.email ? ' checked' : '' ) + '></label>' +
			'<p class="a-help" aria-live="polite" data-ds-msg>' + esc( ds.msg ) + '</p></section>';
	}
	function bindSummary( rerender ) {
		var m = function ( t ) { ds.msg = t; var e = $( '[data-ds-msg]' ); if ( e ) { e.textContent = t; } };
		var tm = $( '[data-ds-time]' ); if ( tm ) { tm.addEventListener( 'change', function () { send( 'POST', 'settings', { digest_time: tm.value } ).then( function () { ds.info.time = tm.value; m( _f( __( 'Saved. It arrives around %s when something is new.', 'stubli' ), tm.value ) ); }, function ( e ) { m( e.message ); } ); } ); }
		var em = $( '[data-ds-email]' ); if ( em ) { em.addEventListener( 'change', function () { send( 'POST', 'settings', { digest_email: em.checked } ).then( function () { ds.info.email = em.checked; m( em.checked ? __( 'Email is on.', 'stubli' ) : __( 'Email is off.', 'stubli' ) ); }, function ( e ) { em.checked = ! em.checked; m( e.message ); } ); } ); }
		var on = $( '[data-ds-on]' ); if ( on ) { on.addEventListener( 'click', function () { ds.busy = true; ds.msg = ''; rerender(); enablePush().then( function () { ds.busy = false; ds.msg = __( 'On. Your summary arrives on this phone once a day, when something is new, and letters and comments from your people as they come.', 'stubli' ); rerender(); }, function ( e ) { ds.busy = false; ds.msg = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); rerender(); } ); } ); }
		var off = $( '[data-ds-off]' ); if ( off ) { off.addEventListener( 'click', function () { ds.busy = true; rerender(); disablePush().then( function () { ds.busy = false; ds.msg = __( 'Off for this phone.', 'stubli' ); rerender(); }, function () { ds.busy = false; rerender(); } ); } ); }
		var lw = $( '[data-ds-letters]' ); if ( lw ) { lw.addEventListener( 'change', function () {
			lw.disabled = true;
			send( 'POST', 'push/letters', { endpoint: ds.ep, on: lw.checked } ).then( function ( r ) { lw.disabled = false; ds.info.letters = !! r.letters; m( r.letters ? __( 'Letters will arrive on this phone.', 'stubli' ) : __( 'Letters won\'t arrive on this phone. They still wait in Letters.', 'stubli' ) ); }, function ( e ) { lw.disabled = false; lw.checked = ! lw.checked; m( e.message ); } );
		} ); }
		var cw = $( '[data-ds-comments]' ); if ( cw ) { cw.addEventListener( 'change', function () {
			cw.disabled = true;
			send( 'POST', 'push/comments', { endpoint: ds.ep, on: cw.checked } ).then( function ( r ) { cw.disabled = false; ds.info.comments = !! r.comments; m( r.comments ? __( 'Comments from your people will arrive on this phone.', 'stubli' ) : __( 'Comments won\'t arrive on this phone. They\'re still in your daily summary.', 'stubli' ) ); }, function ( e ) { cw.disabled = false; cw.checked = ! cw.checked; m( e.message ); } );
		} ); }
		var te = $( '[data-ds-test]' ); if ( te ) { te.addEventListener( 'click', function () { te.disabled = true; send( 'POST', 'push/test', {} ).then( function ( r ) { te.disabled = false; m( r.sent ? __( 'Sent. It should appear in a moment.', 'stubli' ) : __( 'Your phone\'s notification service didn\'t accept it. Turn it off and on again.', 'stubli' ) ); }, function ( e ) { te.disabled = false; m( e.message ); } ); } ); }
	}

	// Redraw one section in place, so whatever else is on screen (an invite link just made) stays.
	function swap( sel, html, bind ) {
		var el = $( sel ); if ( ! el ) { return; }
		var t = document.createElement( 'div' ); t.innerHTML = html;
		var fresh = t.firstElementChild || document.createElement( 'div' );
		el.parentNode.replaceChild( fresh, el ); if ( bind ) { bind(); }
	}
	function redrawSummary() { swap( '[data-summary]', summaryCard(), function () { bindSummary( redrawSummary ); } ); }
	function followForm( where ) {
		return '<form class="a-inline" data-follow="' + where + '"><label class="sr" for="a-follow-' + where + ( '">' + __( 'Their Stubli address', 'stubli' ) + '</label><input id="a-follow-' ) + where + ( '" class="a-field" type="text" inputmode="url" autocomplete="off" placeholder="theirname.com"><button type="submit" class="a-btn quiet">' + __( 'Follow', 'stubli' ) + '</button></form><div class="a-help" data-follow-msg aria-live="polite"></div>' );
	}
	function bindFollow() {
		$$( '[data-follow]' ).forEach( function ( f ) {
			f.addEventListener( 'submit', function ( e ) {
				e.preventDefault();
				var inp = f.querySelector( 'input' ), m = f.nextElementSibling, btn = f.querySelector( 'button' ), v = inp.value.trim();
				if ( ! v ) { inp.focus(); return; }
				if ( ! /^https?:\/\//i.test( v ) ) { v = 'https://' + v; }
				btn.disabled = true; btn.textContent = __( 'Following…', 'stubli' ); m.textContent = '';
				send( 'POST', 'follows', { url: v } ).then( function ( r ) { pp.loaded = false;
					m.textContent = _f( __( 'You\'re following %s. Their photos appear in Home.', 'stubli' ), r && r.name ? r.name : v );
					inp.value = ''; btn.disabled = false; btn.textContent = __( 'Follow', 'stubli' ); feed.loaded = false;
					if ( location.hash === '#setup' && su.loaded ) { send( 'GET', 'setup', null ).then( function ( d ) { su.d.follows = d.follows; renderSetup(); var mm = $( '[data-follow-msg]' ); if ( mm ) { mm.textContent = ( __( 'You\'re following', 'stubli' ) + ' ' ) + ( r && r.name ? r.name : v ) + '.'; } }, function () {} ); }
				}, function ( err ) {
					m.textContent = ( err && err.message ) || __( 'That didn\'t work. Check the address and try again.', 'stubli' );
					btn.disabled = false; btn.textContent = __( 'Follow', 'stubli' );
				} );
			} );
		} );
	}

	/* ── Home: the feed ── */
	// The feed kept on this phone for opening fast, named per person and forgotten on signing out (0.61.2).
	var FEED_KEY = 'stubli-feed-cache' + ( B.uid ? '-' + B.uid : '' );
	if ( B.uid ) { store.del( 'stubli-feed-cache' ); }
	var feed = { items: [], page: 1, more: true, list: '', lists: [], loaded: false, loading: false, seen: +( store.get( 'stubli-seen' ) || 0 ), newSince: 0, open: {} };
	function gentle( iso ) {
		var t = Date.parse( iso ), d = Math.floor( ( Date.now() - t ) / 86400000 );
		if ( ! t ) { return ''; }
		if ( d < 1 ) { var h = Math.floor( ( Date.now() - t ) / 3600000 ); return h < 1 ? __( 'just now', 'stubli' ) : _f( __( '%s h ago', 'stubli' ), h ); }
		if ( d === 1 ) { return __( 'yesterday', 'stubli' ); }
		if ( d < 14 ) { return _f( __( '%s days ago', 'stubli' ), d ); }
		return new Date( t ).toLocaleDateString( undefined, { day: 'numeric', month: 'short', year: d > 300 ? 'numeric' : undefined } );
	}
	function loadFeed( reset ) {
		if ( feed.loading ) { return Promise.resolve(); }
		feed.loading = true;
		if ( reset ) { feed.page = 1; feed.items = []; feed.more = true; }
		var first = feed.page === 1 && ! feed.list;
		var p = send( 'GET', 'feed?page=' + feed.page + ( feed.list ? '&list=' + encodeURIComponent( feed.list ) : '' ), null ).then( function ( rows ) {
			rows = Array.isArray( rows ) ? rows : [];
			feed.items = feed.items.concat( rows ); feed.more = rows.length >= 20; feed.page++; feed.loaded = true; feed.loading = false; feed.error = ''; feed.stale = false; feed.early = false;
			if ( first ) { store.set( FEED_KEY, JSON.stringify( rows.slice( 0, 20 ) ) ); feed.at = Date.now(); }
		}, function ( e ) {
			feed.loading = false; feed.loaded = true; feed.early = false;
			var cached = null;
			if ( first ) { try { cached = JSON.parse( store.get( FEED_KEY ) || 'null' ); } catch ( x ) { cached = null; } }
			if ( Array.isArray( cached ) && cached.length && ! feed.items.length ) {
				// Show what we had last time, with a quiet note.
				feed.items = cached; feed.more = false; feed.stale = true; feed.error = '';
			} else {
				feed.error = ( e && e.code === 'offline' ) ? __( 'No connection right now. Your feed comes back when you\'re online.', 'stubli' ) : __( 'Your feed didn\'t load this time.', 'stubli' );
			}
		} );
		feed.first = first ? p : null;
		return p;
	}
	// What's new shows the newest posts too. When Home has just asked for them, or is asking now, it uses that answer
	// instead of asking the site again (0.80.0, code audit 20 Dec: the app asked for the same feed twice on opening).
	var FEED_FRESH = 60000;
	function newestPosts() {
		if ( ! feed.list && feed.loading && feed.first ) {
			return feed.first.then( function () { return feed.at && ! feed.error && ! feed.stale ? feed.items.slice( 0, 20 ) : send( 'GET', 'feed?page=1', null ); } );
		}
		if ( ! feed.list && feed.at && Date.now() - feed.at < FEED_FRESH && ! feed.error && ! feed.stale && ! feed.early ) {
			return Promise.resolve( feed.items.slice( 0, 20 ) );
		}
		return send( 'GET', 'feed?page=1', null );
	}
	function viewHome() {
		if ( feed.error || feed.stale ) { feed.loaded = false; feed.error = ''; }
		var first = ! feed.loaded;
		// Last time's feed at once, while today's loads; then it's replaced (0.61.2).
		if ( first && ! feed.list ) {
			try { var kept = JSON.parse( store.get( FEED_KEY ) || 'null' ); if ( Array.isArray( kept ) && kept.length ) { feed.items = kept; feed.loaded = true; feed.early = true; feed.more = false; } } catch ( x ) {}
		}
		renderHome();
		if ( first ) {
			Promise.all( [
				send( 'GET', 'follows', null ).then( function ( fl ) {
					feed.follows = Array.isArray( fl ) ? fl : [];
					var names = {};
					feed.follows.forEach( function ( f ) { if ( f.list_name && ! +f.muted ) { names[ f.list_name ] = 1; } } );
					feed.lists = Object.keys( names ).sort();
				}, function () { feed.follows = []; } ),
				loadFeed( true )
			] ).then( function () {
				feed.newSince = feed.items.filter( function ( i ) { return Date.parse( i.published ) > feed.seen; } ).length;
				feed.seenBefore = feed.seen;
				feed.seen = Date.now(); store.set( 'stubli-seen', String( feed.seen ) );
				if ( location.hash === '' || location.hash === '#home' ) { renderHome(); }
				// Ask the site to fetch anything brand new, then refresh quietly.
				send( 'POST', 'sync', {} ).then( function ( r ) {
					if ( r && r.new_items > 0 ) { loadFeed( true ).then( function () { if ( location.hash === '' || location.hash === '#home' ) { renderHome(); } } ); }
				}, function () {} );
			} );
		}
	}
	function retryFeed() {
		feed.error = ''; feed.loaded = false; feed.stale = false; renderHome();
		loadFeed( true ).then( function () { if ( location.hash === '' || location.hash === '#home' ) { renderHome(); } } );
	}
	window.addEventListener( 'online', function () { if ( ( feed.error || feed.stale ) && ( location.hash === '' || location.hash === '#home' ) ) { retryFeed(); } } );
	/* ── Your first day: three small steps, then it goes away ── */
	if ( isStandalone() ) { store.set( 'stubli-installed', '1' ); }
	function fdSteps() {
		var f = B.firstDay || {};
		return [
			{ k: 'home', done: isStandalone() || !! store.get( 'stubli-installed' ), t: homeTitle(), s: __( 'Opens like an app, one tap away.', 'stubli' ), go: '<a class="a-btn a-fd-go" href="#homescreen">' + __( 'Show me', 'stubli' ) + '</a>' },
			{ k: 'photo', done: !! f.photo, t: __( 'Post your first photo', 'stubli' ), s: __( 'It goes on your page and to your followers.', 'stubli' ), go: '<a class="a-btn a-fd-go" href="#new">' + __( 'Post', 'stubli' ) + '</a>' },
			{ k: 'invite', done: !! f.invited, t: __( 'Invite one friend', 'stubli' ), s: __( 'You follow each other once they join.', 'stubli' ), go: '<a class="a-btn a-fd-go" href="#discover/add">' + __( 'Invite', 'stubli' ) + '</a>' }
		];
	}
	function firstDayCard() {
		if ( ! B.firstDay ) { return ''; }
		var steps = fdSteps(), n = steps.filter( function ( x ) { return x.done; } ).length;
		if ( n === steps.length ) {
			return '<section class="a-card a-fd a-fd-done" aria-live="polite"><p><strong>' + __( 'You\'re all set.', 'stubli' ) + '</strong> ' + __( 'Enjoy your Stubli.', 'stubli' ) + '</p><button type="button" class="a-text-btn" data-fd-hide>' + __( 'Close', 'stubli' ) + '</button></section>';
		}
		return '<section class="a-card a-fd" aria-labelledby="a-fd-h"><div class="a-fd-head"><h2 id="a-fd-h">' + __( 'Your first day', 'stubli' ) + '</h2><span class="muted">' + _f( __( '%s of %s', 'stubli' ), n, steps.length ) + '</span></div>' +
			'<div class="a-fd-bar" aria-hidden="true"><span style="width:' + Math.round( 100 * n / steps.length ) + '%"></span></div><ul class="a-fd-list">' + steps.map( function ( x ) {
				return '<li class="' + ( x.done ? 'is-done' : '' ) + '"><span class="a-fd-c" aria-hidden="true">' + ( x.done ? icon( 'check', 14 ) : '' ) + '</span><span class="a-fd-t"><span>' + esc( x.t ) + ( x.done ? '<span class="sr"> ' + __( '(done)', 'stubli' ) + '</span>' : '' ) + '</span>' + ( x.done ? '' : '<small>' + esc( x.s ) + '</small>' ) + '</span>' + ( x.done ? '' : x.go ) + '</li>';
			} ).join( '' ) + '</ul><button type="button" class="a-text-btn a-fd-hide" data-fd-hide>' + __( 'Hide this', 'stubli' ) + '</button></section>';
	}
	/* ── Closing the loop (0.73.0): a friend has joined by your invite, and the once-only notifications question ── */
	function joinedCards() {
		return ( B.joined || [] ).map( function ( j ) {
			var o = originOf( j.site );
			return '<section class="a-card a-joined" aria-label="' + esc( _f( __( '%s has made a Stubli', 'stubli' ), j.name ) ) + '"><div class="a-joined-who">' + face( j.avatar, j.name, 44 ) +
				'<p>' + esc( _f( __( '%s has made a Stubli. You follow each other now.', 'stubli' ), j.name ) ) + '</p></div>' +
				'<div class="a-actions"><a class="a-btn" href="#letters/' + encodeURIComponent( o ) + '/write" data-joined-done="' + esc( j.site ) + '">' + __( 'Say hello', 'stubli' ) + '</a><button type="button" class="a-text-btn" data-joined-done="' + esc( j.site ) + '">' + __( 'Close', 'stubli' ) + '</button></div></section>';
		} ).join( '' );
	}
	// Offered once on each phone, the first time a new Stubli opens from the Home Screen, where phones allow notifications.
	var pa = { busy: false, msg: '', checked: false };
	function pushAskWanted() { return !! B.askPush && B.setupDone && isStandalone() && pushSupported() && ! store.get( 'stubli-push-asked' ) && ( ! ds.loaded || ! ds.on ); }
	function pushAskCard() {
		if ( ! pushAskWanted() ) { return pa.msg ? '<section class="a-card a-push-ask"><p role="status">' + esc( pa.msg ) + '</p></section>' : ''; }
		if ( ! pa.checked ) {
			// Whether this phone already has them on is known only after asking the phone; Home is drawn again then.
			pa.checked = true;
			loadSummary().then( function () { if ( location.hash === '' || location.hash === '#home' ) { var y = window.scrollY; renderHome(); window.scrollTo( 0, y ); } } );
			return '';
		}
		if ( ! ds.loaded ) { return ''; }
		return '<section class="a-card a-push-ask" aria-labelledby="a-pa-h"><h2 id="a-pa-h">' + __( 'Shall Stubli tell this phone when a friend writes to you?', 'stubli' ) + '</h2>' +
			'<div class="a-actions"><button type="button" class="a-btn" data-pa-yes' + ( pa.busy ? ' disabled' : '' ) + '>' + ( pa.busy ? __( 'Asking your phone…', 'stubli' ) : __( 'Yes, tell me', 'stubli' ) ) + '</button><button type="button" class="a-text-btn" data-pa-no' + ( pa.busy ? ' disabled' : '' ) + '>' + __( 'Not now', 'stubli' ) + '</button></div></section>';
	}
	function bindLoop() {
		$$( '[data-joined-done]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				var site = b.dataset.joinedDone;
				B.joined = ( B.joined || [] ).filter( function ( j ) { return j.site !== site; } );
				send( 'POST', 'joined/done', { site: site } ).catch( function () {} );
				if ( b.tagName === 'BUTTON' ) { var y = window.scrollY; renderHome(); window.scrollTo( 0, y ); }
			} );
		} );
		var again = function () { if ( location.hash === '' || location.hash === '#home' ) { var y = window.scrollY; renderHome(); window.scrollTo( 0, y ); } };
		var no = $( '[data-pa-no]' ); if ( no ) { no.addEventListener( 'click', function () { store.set( 'stubli-push-asked', '1' ); pa.msg = ''; again(); } ); }
		var yes = $( '[data-pa-yes]' );
		if ( yes ) {
			yes.addEventListener( 'click', function () {
				pa.busy = true; again();
				enablePush().then( function () {
					store.set( 'stubli-push-asked', '1' ); pa.busy = false;
					pa.msg = __( 'On. Your summary arrives on this phone once a day, when something is new, and letters and comments from your people as they come.', 'stubli' );
					again();
				}, function ( e ) {
					store.set( 'stubli-push-asked', '1' ); pa.busy = false;
					pa.msg = ( e && e.message ) || __( 'That didn\'t work. You can try again later in Profile → Settings → Notifications.', 'stubli' );
					again();
				} );
			} );
		}
	}
	/* ── Add to Home Screen, said where an iPhone user sees it (0.74.0, iPhone audit; every iPhone browser since 0.76.0) ── */
	// In a browser tab an iPhone or iPad gets no notifications, and the browser's own bar sits under Stubli's. One line at the top of
	// Home says how to put Stubli on the Home Screen, until it is there or the line is closed. Not while the first-day
	// card shows (it has the same step).
	function homeScreenLine() {
		var p = plat();
		if ( ! p.ios || isStandalone() || ! B.setupDone || store.get( 'stubli-hs-line' ) || ( B.firstDay && ! store.get( 'stubli-installed' ) ) ) { return ''; }
		return '<section class="a-card a-hs-line" aria-label="' + esc( __( 'Add to Home Screen', 'stubli' ) ) + '"><p><strong>' + _f( __( 'To hear from your people on this %s, put Stubli on your Home Screen.', 'stubli' ), p.os ) + '</strong> ' + howToAdd() + '</p>' +
			'<button type="button" class="a-text-btn" data-hs-close>' + __( 'Not now', 'stubli' ) + '</button></section>';
	}
	function bindHomeScreenLine() {
		var c = $( '[data-hs-close]' ); if ( c ) { c.addEventListener( 'click', function () { store.set( 'stubli-hs-line', '1' ); var y = window.scrollY; renderHome(); window.scrollTo( 0, y ); } ); }
	}
	/* ── Not launched yet (0.88.0, words approved by Celestine 30 Dec): WordPress.com keeps a new site behind its Coming
	   soon page until its owner launches it. Shown while that is so; Not now puts it away on this device for a week. ── */
	function launchWanted() { return !! B.notLaunched && B.setupDone && Date.now() - ( +store.get( 'stubli-launch-later' ) || 0 ) > 7 * 864e5; }
	function launchCard() {
		if ( ! launchWanted() ) { return ''; }
		return '<section class="a-card a-launch" aria-labelledby="a-la-h"><h2 id="a-la-h">' + __( 'Friends can\'t see your page yet', 'stubli' ) + '</h2>' +
			'<div class="a-wp" role="img" aria-label="' + esc( __( 'A WordPress screen with a button: Launch site', 'stubli' ) ) + '"><span class="a-wp-bar"></span><span class="a-wp-page"><i></i><b>' + __( 'Launch site', 'stubli' ) + '</b></span></div>' +
			'<p>' + __( 'WordPress.com keeps a new site hidden until you launch it. Tap Launch site there, then come back here.', 'stubli' ) + '</p>' +
			'<div class="a-actions"><a class="a-btn" href="' + esc( B.launchUrl ) + '" target="_blank" rel="noopener">' + __( 'Continue to WordPress', 'stubli' ) + '</a><button type="button" class="a-text-btn" data-la-later>' + __( 'Not now', 'stubli' ) + '</button></div></section>';
	}
	function redrawHome() { if ( location.hash === '' || location.hash === '#home' ) { var y = window.scrollY; renderHome(); window.scrollTo( 0, y ); } }
	function bindLaunch() {
		var later = $( '[data-la-later]' ); if ( later ) { later.addEventListener( 'click', function () { store.set( 'stubli-launch-later', String( Date.now() ) ); redrawHome(); } ); }
	}
	// Back from WordPress.com: the card goes by itself once the site is launched.
	var laBusy = false;
	function checkLaunch() {
		if ( document.hidden || ! B.notLaunched || laBusy ) { return; }
		laBusy = true;
		send( 'GET', 'launch', null ).then( function ( r ) { laBusy = false; if ( r && r.hidden === false ) { B.notLaunched = false; redrawHome(); } }, function () { laBusy = false; } );
	}
	document.addEventListener( 'visibilitychange', checkLaunch );
	window.addEventListener( 'focus', checkLaunch );
	/* ── Anonymous counts (0.79.0): a Stubli set up before 0.79.0 is asked once, here, until Yes or Not now ── */
	var COUNTS_WHY = function () { return __( 'Once a week, your site tells stubli.app which versions it runs and which parts of Stubli are on, with rough counts like “1–5 posts this week”. Nothing that says who you are, who your people are or what you share.', 'stubli' ); };
	var COUNTS_SHORT = function () { return __( 'Share a few anonymous counts with stubli.app once a week, like your Stubli version and which parts you use. Never your posts, your people or your site\'s address.', 'stubli' ); };
	var COUNTS_FOR = function () { return __( 'It helps Celestine decide what to fix and what to make next.', 'stubli' ); };
	function countsAskCard() {
		if ( ! B.countsAsk || B.firstDay || launchWanted() ) { return ''; }
		return '<section class="a-card a-counts-ask" aria-labelledby="a-ca-h"><h2 id="a-ca-h">' + __( 'Help make Stubli better?', 'stubli' ) + '</h2><p>' + esc( COUNTS_SHORT() ) + '</p>' +
			'<div class="a-actions"><button type="button" class="a-btn" data-ca-pick="1">' + __( 'Yes, share counts', 'stubli' ) + '</button><button type="button" class="a-text-btn" data-ca-pick="0">' + __( 'Not now', 'stubli' ) + '</button></div>' +
			'<p class="muted a-sn-small">' + __( 'You can change it any time in Settings,', 'stubli' ) + ' <a href="#more/counts" data-ca-what>' + __( 'where you can also see exactly what\'s sent', 'stubli' ) + '</a>.</p></section>';
	}
	function bindCountsAsk() {
		// "See exactly what's sent" lands on the card itself, opened, on its own screen in Settings (0.84.0).
		$$( '[data-ca-pick]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				var yes = b.dataset.caPick === '1';
				B.countsAsk = false;
				send( 'POST', 'counts/mine', { on: yes } ).then( function ( r ) { cn.on = !! r.on; cn.message = r.message; }, function () {} );
				var y = window.scrollY; renderHome(); window.scrollTo( 0, y );
			} );
		} );
	}
	/* ── Support Stubli, once: about four weeks after setup, until Support Stubli or Not now (0.72.0) ── */
	function supportNoteCard() {
		if ( ! B.supportNote || B.firstDay || B.countsAsk || launchWanted() ) { return ''; } // One ask at a time.
		return '<section class="a-card a-support-note" aria-labelledby="a-sn-h"><h2 id="a-sn-h">' + __( 'A month in your Stubli', 'stubli' ) + '</h2><p>' + __( 'Stubli is made and looked after by one person, Celestine, so it can stay free, calm and ad-free for the long run. If it\'s become part of your days, you can help keep it going.', 'stubli' ) + '</p>' +
			'<div class="a-actions"><a class="a-btn" href="' + SUPPORT_URL + '" target="_blank" rel="noopener" data-sn-done>' + __( 'Support Stubli', 'stubli' ) + '</a><button type="button" class="a-text-btn" data-sn-done>' + __( 'Not now', 'stubli' ) + '</button></div>' +
			'<p class="muted a-sn-small">' + __( 'This note shows once. A gift unlocks nothing: every Stubli is the same for everyone.', 'stubli' ) + '</p></section>';
	}
	function bindSupportNote() {
		$$( '[data-sn-done]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				B.supportNote = false;
				send( 'POST', 'supportnote', {} ).catch( function () {} );
				// The link opens in a new tab; put the note away once it has gone.
				setTimeout( function () { if ( location.hash === '' || location.hash === '#home' ) { var y = window.scrollY; renderHome(); window.scrollTo( 0, y ); } }, 0 );
			} );
		} );
	}
	function bindFirstDay() {
		var hide = $( '[data-fd-hide]' ); if ( hide ) { hide.addEventListener( 'click', function () { B.firstDay = null; renderHome(); send( 'POST', 'firstday', {} ).catch( function () {} ); } ); }
	}
	function renderHome() {
		var body = '';
		if ( ! feed.loaded ) {
			body = ( '<div class="a-feed-skel" aria-hidden="true"><span></span><span></span></div><p class="sr" role="status">' + __( 'Loading your feed…', 'stubli' ) + '</p>' );
		} else if ( feed.error ) {
			body = '<div class="a-notice" role="alert"><p>' + esc( feed.error ) + ( '</p><button type="button" class="a-btn quiet" data-feed-retry>' + __( 'Try again', 'stubli' ) + '</button></div>' );
		} else if ( ! feed.early && ! feed.stale && ! ( feed.follows || [] ).length ) {
			body = ( '<section class="a-card"><h2>' + __( 'Your feed is waiting', 'stubli' ) + '</h2><p class="muted">' + __( 'Follow someone and their new photos will appear here, newest first. No ads, no suggestions, just the people you chose.', 'stubli' ) + '</p>' ) + followForm( 'home' ) + '</section>' +
				( '<section class="a-card"><h2>' + __( 'Or invite a friend', 'stubli' ) + '</h2><p class="muted">' + __( 'When they\'ve set up their Stubli, you follow each other automatically.', 'stubli' ) + '</p><div data-invite-out></div><button type="button" class="a-btn quiet" data-invite>' + __( 'Create an invite link', 'stubli' ) + '</button></section>' );
		} else {
			var pills = '';
			if ( feed.lists.length ) {
				pills = '<div class="a-chips a-filter" role="group" aria-label="' + esc( __( 'Show', 'stubli' ) ) + '">' + [ '' ].concat( feed.lists ).map( function ( l ) {
					return '<button type="button" class="a-chip" aria-pressed="' + ( feed.list === l ) + '" data-list="' + esc( l ) + '">' + esc( l || __( 'All', 'stubli' ) ) + '</button>';
				} ).join( '' ) + '</div>';
			}
			body = pills + ( feed.items.length ? feed.items.map( item ).join( '' ) : ( '<div class="a-empty-feed"><p class="muted">' + __( 'Nothing here yet. Follow a few people and their new posts arrive here, every 15 minutes or so.', 'stubli' ) + '</p><div class="a-actions"><a class="a-btn" href="#discover">' + __( 'Find people in Discover', 'stubli' ) + '</a><a class="a-btn quiet" href="#more">' + __( 'Invite a friend', 'stubli' ) + '</a></div></div>' ) ) +
				( feed.more && feed.items.length ? ( '<button type="button" class="a-btn quiet wide" data-older>' + __( 'More posts', 'stubli' ) + '</button>' ) : '' ) +
				( feed.early ? '<p class="sr" role="status">' + __( 'Loading your feed…', 'stubli' ) + '</p>' : '' ) +
				( feed.items.length && ! feed.more && ! feed.early ? '<div class="a-end">' + sky( 28 ) + ( '<strong>' + __( 'That\'s everything for now', 'stubli' ) + '</strong><span class="muted">' + __( 'You\'re all caught up.', 'stubli' ) + ' ' ) + esc( endLine() ) + '</span></div>' : '' );
		}
		var sub = feed.stale ? __( 'Offline. Showing your feed from last time.', 'stubli' ) : feed.loaded && feed.newSince ? _f( __( '%s new since your last visit', 'stubli' ), feed.newSince ) : '';
		root.innerHTML = '<main class="a-main" id="main">' + topRow() +
			'<h1 class="a-greet a-greet-sky">' + sky( 36 ) + '<span>' + esc( greeting() ) + '</span></h1>' + ( sub ? '<p class="muted" style="margin:-2px 0 14px">' + esc( sub ) + '</p>' : '' ) +
			homeScreenLine() + setupCard() + launchCard() + pushAskCard() + joinedCards() + firstDayCard() + countsAskCard() + supportNoteCard() + body + '</main>' + bar( 'home' );
		bindFollow(); bindInvite(); bindFirstDay(); bindLaunch(); bindCountsAsk(); bindSupportNote(); bindLoop(); bindHomeScreenLine();
		var fr = $( '[data-feed-retry]' ); if ( fr ) { fr.addEventListener( 'click', retryFeed ); }
		$$( '[data-list]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { feed.list = b.dataset.list; loadFeed( true ).then( renderHome ); } ); } );
		var older = $( '[data-older]' );
		if ( older ) { older.addEventListener( 'click', function () { older.disabled = true; older.textContent = __( 'Loading…', 'stubli' ); var y = window.scrollY; loadFeed( false ).then( function () { renderHome(); window.scrollTo( 0, y ); } ); } ); }
		bindItems();
	}
	// The other Stubli by its name (or its address when it has none), never 'they' (0.52.7; Celestine: names, never pronouns).
	function whoOf( it ) {
		var a = ( it && it.author ) || {}, n = unent( a.name || '' ).trim();
		return n || hostOf( a.url ) || __( 'the other Stubli', 'stubli' );
	}
	// The follow behind a Home post: its id from the feed, else matched by address (posts cached before 0.60.0).
	function followOf( it ) {
		if ( it && +it.follow ) { return +it.follow; }
		var o = originOf( it && it.author && it.author.url ), f = o && ( feed.follows || [] ).filter( function ( x ) { return originOf( x.site_url ) === o; } )[ 0 ];
		return f ? +f.id : 0;
	}
	// Long words fold after a few lines with "more", like Instagram (0.68.0, audit items 10 and 16): a caption after one
	// line in Home and three on a post screen, a bio after three. "more" sits on the last line, over the words, so nothing
	// moves when it appears; tapping it opens the rest in place, downwards. Remembered for the session.
	var foldOpen = {};
	function foldHtml( key, inner, n, tag, cls ) {
		tag = tag || 'div';
		if ( ! n || foldOpen[ key ] ) { return '<' + tag + ' class="' + cls + '">' + inner + '</' + tag + '>'; }
		return '<div class="a-fold-wrap"><' + tag + ' class="' + cls + ' a-fold is-folded" style="--fold:' + n + '" data-fold="' + esc( key ) + '">' + inner + '</' + tag + '></div>';
	}
	function bindFolds() {
		$$( '[data-fold].is-folded' ).forEach( function ( el ) {
			if ( el.scrollHeight <= el.clientHeight + 2 ) { el.classList.remove( 'is-folded' ); return; }
			if ( el.parentNode.querySelector( '.a-fold-more' ) ) { return; }
			el.insertAdjacentHTML( 'afterend', '<button type="button" class="a-fold-more" aria-expanded="false"><span>' + esc( _x( 'more', 'show the rest of the words', 'stubli' ) ) + '</span></button>' );
			var b = el.nextElementSibling;
			b.addEventListener( 'click', function () {
				foldOpen[ el.dataset.fold ] = true; el.classList.remove( 'is-folded' ); b.parentNode.removeChild( b );
				el.setAttribute( 'tabindex', '-1' ); el.focus( { preventScroll: true } );
			} );
		} );
	}
	// o.page: drawn on that person's own page in the app (0.63.0), so no link to it and no Unfollow ⋯.
	function item( it, o ) {
		if ( it.gone && it.mutedFid ) { return '<p class="a-help a-item-gone" role="status">' + esc( _f( __( 'You muted %s. Nobody is told.', 'stubli' ), it.gone ) ) + ' <button type="button" class="a-text-btn" data-item-unmute="' + it.mutedFid + '">' + __( 'Undo', 'stubli' ) + '</button></p>'; }
		if ( it.gone ) { return '<p class="a-help a-item-gone" role="status">' + esc( _f( __( 'You no longer follow %s.', 'stubli' ), it.gone ) ) + '</p>'; }
		var imgs = ( it.images && it.images.length ? it.images : ( it.image ? [ { url: it.image, alt: '' } ] : [] ) );
		var isNew = Date.parse( it.published ) > ( feed.seenBefore || 0 ) && feed.seenBefore;
		var note = it.content_note && ! feed.open[ it.id ];
		var onPage = !! ( o && o.page ), fid = followOf( it ), asked = fid && ! onPage && feed.ask === String( it.id ), who = whoOf( it );
		var menu = fid && ! onPage && ! asked && feed.menu === String( it.id ), site = it.author && it.author.url;
		// Someone you follow opens their page in the app (0.63.0); anyone else keeps the link to their website.
		var to = fid ? '#friend/' + fid : it.author.url;
		// The caption folds after one line in Home and three on a post screen (0.68.0, audit item 16); a journal entry's never.
		var fold = o && typeof o === 'object' && undefined !== o.fold ? o.fold : 1;
		// A post opened from a grid (0.74.1, iPhone check): the grid's small picture, already on the phone, shows under
		// the first photo at once, until the large one has come.
		var t0 = onPage && ! note && imgs[ 0 ] && ! imgs[ 0 ].video && imgs[ 0 ].tile && imgs[ 0 ].tile !== imgs[ 0 ].url ? imgs[ 0 ].tile : '';
		var under = t0 ? '<img class="a-pic-under" src="' + esc( t0 ) + '" alt="" aria-hidden="true">' : '';
		return '<article class="a-item" data-item="' + it.id + '">' +
			'<header class="a-item-head">' + ( onPage ? face( it.author.avatar, it.author.name, 32 ) : '<a class="a-item-face" href="' + esc( to ) + '" tabindex="-1" aria-hidden="true">' + face( it.author.avatar, it.author.name, 32 ) + '</a>' ) +
			'<span>' + ( onPage ? '<strong>' + esc( unent( it.author.name ) ) + '</strong>' : '<a class="a-item-who" href="' + esc( to ) + '"><strong>' + esc( unent( it.author.name ) ) + '</strong></a>' ) + ' <span class="muted">' + esc( gentle( it.published ) ) + '</span>' + ( it.audience === 'friends' ? ( ' <span class="a-friends-tag">' + __( 'Friends only', 'stubli' ) + '</span>' ) : '' ) + ( isNew ? ( ' <span class="a-new">' + __( 'New', 'stubli' ) + '</span>' ) : '' ) + '</span>' +
			// The post's ⋯ (0.74.0, iPhone audit): a small menu, like Instagram's, with their page, Mute and Unfollow. Unfollow
			// is red text, never the main button, and still asks first (0.60.0 had ⋯ open the Unfollow question at once).
			( fid && ! onPage ? '<button type="button" class="a-item-more" data-item-more="' + it.id + '" aria-haspopup="true" aria-expanded="' + ( menu || asked ? 'true' : 'false' ) + '" aria-label="' + esc( __( 'Options', 'stubli' ) ) + '">' + icon( 'dots', 20 ) + '</button>' : '' ) +
			( menu ? '<div class="a-fr-menu a-item-menu" data-item-menu>' +
				( /^https?:\/\//.test( site || '' ) ? '<a class="a-fr-menu-i a-fr-out" href="' + esc( site ) + '" target="_blank" rel="noopener">' + esc( _f( __( 'See %s\'s page', 'stubli' ), who ) ) + ' <span aria-hidden="true">↗</span></a>' : '' ) +
				'<button type="button" class="a-fr-menu-i" data-item-mute="' + it.id + '"' + ( feed.askBusy ? ' disabled' : '' ) + '>' + __( 'Mute', 'stubli' ) + '<span class="sr"> ' + esc( who ) + '</span></button>' +
				'<button type="button" class="a-fr-menu-i a-menu-danger" data-item-menu-unfollow="' + it.id + '">' + esc( _f( __( 'Unfollow %s', 'stubli' ), who ) ) + '</button>' +
				( feed.askMsg ? '<p class="a-help" role="alert">' + esc( feed.askMsg ) + '</p>' : '' ) + '</div>' : '' ) +
			// Your own post: its ⋯ (Pin, Edit post, Comments) sits on the post itself, as each post in a list has its own (0.68.0).
			( o && o.own ? '<button type="button" class="a-item-more" data-post-more="' + it.id + '" aria-haspopup="dialog" aria-label="' + esc( __( 'Photo options', 'stubli' ) ) + '">' + icon( 'dots', 20 ) + '</button>' : '' ) + '</header>' +
			( asked ? '<div class="a-item-ask" data-item-ask><p><strong>' + esc( _f( __( 'Unfollow %s?', 'stubli' ), who ) ) + '</strong></p><p class="muted small">' + esc( _f( __( '%s\'s posts leave your Home, and friends only posts stop. Nobody is told.', 'stubli' ), who ) ) + '</p>' +
				// Keep following is the main button, Unfollow the quiet one (0.74.0, iPhone audit: a mis-tap kept a friend).
				'<div class="a-actions"><button type="button" class="a-btn" data-item-keep>' + __( 'Keep following', 'stubli' ) + '</button><button type="button" class="a-btn quiet" data-item-unfollow="' + it.id + '"' + ( feed.askBusy ? ' disabled' : '' ) + '>' + ( feed.askBusy ? __( 'Unfollowing…', 'stubli' ) : __( 'Unfollow', 'stubli' ) ) + '</button></div>' +
				// Mute (0.67.1, audit B3): keep following, but their posts leave Home. Undone in place, or in Blocked and muted.
				'<p class="muted small a-mute-line">' + esc( _f( __( 'Or mute %s: you keep following, and %s\'s posts leave your Home.', 'stubli' ), who, who ) ) + ' <button type="button" class="a-btn quiet" data-item-mute="' + it.id + '"' + ( feed.askBusy ? ' disabled' : '' ) + '>' + __( 'Mute', 'stubli' ) + '<span class="sr"> ' + esc( who ) + '</span></button></p>' +
				( feed.askMsg ? '<p class="a-help" role="alert">' + esc( feed.askMsg ) + '</p>' : '' ) + '</div>' : '' ) +
			( imgs.length ? '<div class="a-photos' + ( note ? ' has-note' : '' ) + ( under ? ' has-under' : '' ) + '">' + under + '<div class="a-track" tabindex="0" aria-label="' + esc( __( 'Photos', 'stubli' ) ) + '">' + imgs.map( function ( im ) {
					if ( im.video && /^https?:\/\//.test( im.video ) ) {
						return '<button type="button" class="a-play" data-play="' + esc( im.video ) + '" data-type="' + esc( im.type || 'video/mp4' ) + '" aria-label="' + esc( note ? __( 'Play video', 'stubli' ) : ( im.alt ? _f( __( 'Play video: %s', 'stubli' ), im.alt ) : __( 'Play video', 'stubli' ) ) ) + '"><img src="' + esc( im.url ) + '" alt="" loading="lazy" decoding="async"><span class="a-play-icon" aria-hidden="true">' + icon( 'play', 28 ) + '</span></button>';
					}
					return '<img src="' + esc( im.url ) + '" alt="' + esc( note ? '' : ( im.alt || '' ) ) + '" loading="lazy" decoding="async">';
				} ).join( '' ) + '</div>' +
				// Several photos: "1/8" at the top right and dots under them (0.68.0, audit item 17), as on Instagram.
				( imgs.length > 1 ? '<span class="a-count-pill" aria-hidden="true">1/' + imgs.length + '</span>' : '' ) +
				( note ? '<button type="button" class="a-reveal" data-reveal="' + it.id + '"><strong>' + esc( it.content_note ) + ( '</strong><span>' + __( 'Show photo', 'stubli' ) + '</span></button>' ) : '' ) + '</div>' +
				( imgs.length > 1 ? '<div class="a-dots" aria-hidden="true">' + imgs.map( function ( im, i ) { return '<span' + ( i ? '' : ' class="is-on"' ) + '></span>'; } ).join( '' ) + '</div>' : '' ) : '' ) +
			( it.caption_html ? '<div class="a-caption">' + foldHtml( 'cap:' + it.id + ':' + fold, it.caption_html, fold, 'div', 'a-cap-in' ) + '</div>' : '' ) +
			// Comment and Share with their icons, in Instagram's place, under every post (0.84.0). Your own post's Comment opens
			// its comments, to read and answer. Share hands over the post's own link; a friends only post has none to give.
			'<div class="a-item-acts">' + ( o && o.own ? '<a class="a-text-btn" href="#comments/' + it.id + '">' + icon( 'bubble', 22 ) + __( 'Comment', 'stubli' ) + '</a>' :
				'<button type="button" class="a-text-btn" data-comment="' + it.id + '" aria-haspopup="dialog">' + icon( 'bubble', 22 ) + __( 'Comment', 'stubli' ) + '</button>' ) +
				( canShare( it ) ? '<button type="button" class="a-text-btn" data-share-post="' + it.id + '">' + icon( 'share', 22 ) + __( 'Share', 'stubli' ) + '</button>' : '' ) +
				( it.my_comments ? '<span class="muted small a-item-said">' + __( 'You commented', 'stubli' ) + '</span>' : '' ) + '</div>' +
			'</article>';
	}
	function canShare( it ) { return it.audience !== 'friends' && /^https?:\/\//.test( it.permalink || '' ); }
	// The phone's own share menu; where there is none, the link is copied.
	function shareLink( title, url, copied ) {
		if ( navigator.share ) { navigator.share( { title: title, url: url } ).catch( function () {} ); return; }
		var no = function () { toast( url ); };
		if ( navigator.clipboard ) { navigator.clipboard.writeText( url ).then( function () { toast( copied ); }, no ); } else { no(); }
	}
	// redraw and list: the screen the posts are on and its posts (Home's by default; a friend's page, 0.63.0).
	function bindItems( redraw, list ) {
		var draw = redraw || renderHome, posts = function () { return list ? list() : feed.items; };
		var stay = function () { var y = window.scrollY; draw(); window.scrollTo( 0, y ); };
		$$( '[data-item-more]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var id = b.dataset.itemMore, open = feed.menu === id || feed.ask === id;
			feed.menu = open ? '' : id; feed.ask = ''; feed.askMsg = ''; stay();
			var go = $( '[data-item-menu] a, [data-item-menu] button' ) || $( '[data-item-more="' + id + '"]' ); if ( go ) { go.focus( { preventScroll: true } ); }
		} ); } );
		var mun = $( '[data-item-menu-unfollow]' ); if ( mun ) { mun.addEventListener( 'click', function () {
			feed.ask = mun.dataset.itemMenuUnfollow; feed.menu = ''; feed.askMsg = ''; stay();
			var k = $( '[data-item-keep]' ); if ( k ) { k.focus( { preventScroll: true } ); }
		} ); }
		$$( '[data-item-menu] a' ).forEach( function ( ml ) { ml.addEventListener( 'click', function () { feed.menu = ''; setTimeout( stay, 0 ); } ); } );
		var keep = $( '[data-item-keep]' ); if ( keep ) { keep.addEventListener( 'click', function () {
			var id = feed.ask; feed.ask = ''; feed.askMsg = ''; stay();
			var back = $( '[data-item-more="' + id + '"]' ); if ( back ) { back.focus( { preventScroll: true } ); }
		} ); }
		var un = $( '[data-item-unfollow]' ); if ( un ) { un.addEventListener( 'click', function () {
			var it = feed.items.filter( function ( x ) { return String( x.id ) === String( un.dataset.itemUnfollow ); } )[ 0 ], fid = followOf( it ), name = whoOf( it ), o = originOf( it && it.author && it.author.url );
			if ( ! fid ) { return; }
			feed.askBusy = true; feed.askMsg = ''; stay();
			send( 'DELETE', 'follows/' + fid, null ).then( function () {
				frForget( fid );
				// The post becomes a quiet line; that person's other posts leave Home.
				var theirs = function ( x ) { return ! x.gone && ( +x.follow === fid || ( o && originOf( x.author && x.author.url ) === o ) ); };
				feed.items = feed.items.map( function ( x ) { return x === it ? { id: 'gone-' + fid, gone: name } : x; } ).filter( function ( x ) { return ! theirs( x ); } );
				feed.follows = ( feed.follows || [] ).filter( function ( x ) { return +x.id !== fid; } );
				pp.list = ( pp.list || [] ).filter( function ( x ) { return +x.id !== fid; } ); pp.loaded = false;
				store.set( FEED_KEY, JSON.stringify( feed.items.filter( function ( x ) { return ! x.gone; } ).slice( 0, 20 ) ) );
				feed.ask = ''; feed.askBusy = false; stay();
				var g = $( '.a-item-gone' ); if ( g ) { g.setAttribute( 'tabindex', '-1' ); g.focus( { preventScroll: true } ); }
			}, function ( e ) { feed.askBusy = false; feed.askMsg = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); stay(); } );
		} ); }
		var mu = $( '[data-item-mute]' ); if ( mu ) { mu.addEventListener( 'click', function () {
			var it = feed.items.filter( function ( x ) { return String( x.id ) === String( mu.dataset.itemMute ); } )[ 0 ], fid = followOf( it ), name = whoOf( it );
			if ( ! fid ) { return; }
			feed.askBusy = true; feed.askMsg = ''; stay();
			var at = feed.items.indexOf( it );
			setMuted( fid, true ).then( function () {
				// The post becomes a quiet line with Undo; that person's other posts leave Home.
				feed.items.splice( Math.max( 0, Math.min( at, feed.items.length ) ), 0, { id: 'gone-' + fid, gone: name, mutedFid: fid } );
				feed.ask = ''; feed.menu = ''; feed.askBusy = false; stay();
				var g = $( '.a-item-gone' ); if ( g ) { g.setAttribute( 'tabindex', '-1' ); g.focus( { preventScroll: true } ); }
			}, function ( e ) { feed.askBusy = false; feed.askMsg = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); stay(); } );
		} ); }
		$$( '[data-item-unmute]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var fid = +b.dataset.itemUnmute; b.disabled = true;
			setMuted( fid, false ).then( function () { if ( draw === renderHome ) { viewHome(); } else { stay(); } }, function ( e ) { b.disabled = false; toast( e.message ); } );
		} ); } );
		$$( '[data-reveal]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { feed.open[ b.dataset.reveal ] = true; stay(); } ); } );
		// Comment opens the conversation in a sheet (0.68.0, audit item 1), like Instagram.
		$$( '[data-comment]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var id = b.dataset.comment, it = posts().filter( function ( x ) { return String( x.id ) === String( id ); } )[ 0 ];
			if ( it ) { csOpen( it, '[data-comment="' + id + '"]' ); }
		} ); } );
		$$( '[data-share-post]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var it = posts().filter( function ( x ) { return String( x.id ) === b.dataset.sharePost; } )[ 0 ];
			if ( it ) { shareLink( whoOf( it ), it.permalink, __( 'Link to the post copied.', 'stubli' ) ); }
		} ); } );
		$$( '[data-play]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				// Tap to play, with sound. Nothing downloads before the tap.
				var v = document.createElement( 'video' ), img = b.querySelector( 'img' ), src = document.createElement( 'source' );
				v.controls = true; v.playsInline = true; v.setAttribute( 'playsinline', '' ); v.className = 'a-video';
				if ( img ) { v.poster = img.src; if ( img.naturalWidth ) { v.style.aspectRatio = img.naturalWidth + ' / ' + img.naturalHeight; } }
				src.src = b.dataset.play; src.type = b.dataset.type; v.appendChild( src );
				b.parentNode.replaceChild( v, b ); v.focus();
				var pr = v.play(); if ( pr && pr.catch ) { pr.catch( function () {} ); }
			} );
		} );
		$$( '.a-photos .a-track' ).forEach( function ( tr ) {
			var pill = tr.parentNode.querySelector( '.a-count-pill' ), n = tr.children.length, dots = tr.parentNode.nextElementSibling, at = 0;
			zoomBind( tr );
			if ( ! pill ) { return; }
			dots = dots && dots.classList.contains( 'a-dots' ) ? dots.children : [];
			tr.addEventListener( 'scroll', function () {
				var i = Math.min( n - 1, Math.max( 0, Math.round( tr.scrollLeft / Math.max( 1, tr.clientWidth ) ) ) );
				if ( i === at ) { return; }
				if ( dots[ at ] ) { dots[ at ].className = ''; }
				at = i; pill.textContent = ( i + 1 ) + '/' + n;
				if ( dots[ i ] ) { dots[ i ].className = 'is-on'; }
				zoomReset();
			}, { passive: true } );
		} );
		bindFolds();
	}

	/* ── Pinch to zoom a photo (0.68.0, audit item 17) ── */
	// Two fingers on a photo in a post zoom it, up to four times, inside the photo's own frame (the strip of photos clips
	// it), and move it while both fingers are down. One finger always scrolls the page or the photos, and the edge
	// back-swipe is the phone's, so nothing of the page is taken over. A double tap, the phone's Back (a step in history,
	// like a sheet's) or Escape puts it back first. With reduced motion it snaps back instead of easing.
	var zm = null;
	function zoomSet( z ) {
		var w = z.img.offsetWidth, hh = z.img.offsetHeight;
		var mx = ( z.s - 1 ) * w / 2, my = ( z.s - 1 ) * hh / 2;
		z.x = Math.max( -mx, Math.min( mx, z.x ) ); z.y = Math.max( -my, Math.min( my, z.y ) );
		z.img.style.transform = z.s > 1 ? 'translate(' + z.x.toFixed( 1 ) + 'px,' + z.y.toFixed( 1 ) + 'px) scale(' + z.s.toFixed( 3 ) + ')' : '';
	}
	function zoomReset( keepStep ) {
		var z = zm; if ( ! z ) { return; }
		zm = null;
		if ( z.img ) { z.img.classList.remove( 'is-zooming' ); z.img.style.transform = ''; z.img.classList.remove( 'is-zoomed' ); }
		if ( ! keepStep ) { sheetGone( z ); }
	}
	function zoomBind( tr ) {
		var pin = null, tap = 0, tapX = 0, tapY = 0;
		var dist = function ( t ) { return Math.hypot( t[ 0 ].clientX - t[ 1 ].clientX, t[ 0 ].clientY - t[ 1 ].clientY ); };
		var mid = function ( t ) { return { x: ( t[ 0 ].clientX + t[ 1 ].clientX ) / 2, y: ( t[ 0 ].clientY + t[ 1 ].clientY ) / 2 }; };
		tr.addEventListener( 'touchstart', function ( e ) {
			var img = e.target && e.target.closest ? e.target.closest( '.a-track > img' ) : null;
			if ( e.touches.length !== 2 || ! img || img.closest( '.has-note' ) ) { pin = null; return; }
			if ( zm && zm.img !== img ) { zoomReset(); }
			if ( ! zm ) { zm = { img: img, s: 1, x: 0, y: 0, hist: false }; }
			pin = { d: dist( e.touches ), s: zm.s, x: zm.x, y: zm.y, m: mid( e.touches ) };
			img.classList.add( 'is-zooming' );
		}, { passive: true } );
		tr.addEventListener( 'touchmove', function ( e ) {
			if ( ! pin || ! zm || e.touches.length !== 2 ) { return; }
			e.preventDefault();
			var m = mid( e.touches );
			zm.s = Math.max( 1, Math.min( 4, pin.s * dist( e.touches ) / Math.max( 1, pin.d ) ) );
			zm.x = pin.x + m.x - pin.m.x; zm.y = pin.y + m.y - pin.m.y;
			zoomSet( zm );
		}, { passive: false } );
		tr.addEventListener( 'touchend', function ( e ) {
			if ( pin && e.touches.length < 2 ) {
				pin = null;
				if ( zm ) {
					zm.img.classList.remove( 'is-zooming' );
					if ( zm.s <= 1.02 ) { zoomReset(); } else { zm.img.classList.add( 'is-zoomed' ); if ( ! zm.hist ) { sheetCame( zm ); } }
				}
				tap = 0; return;
			}
			if ( e.touches.length || e.changedTouches.length !== 1 ) { return; }
			var t = e.changedTouches[ 0 ], now = Date.now();
			if ( zm && now - tap < 320 && Math.abs( t.clientX - tapX ) < 30 && Math.abs( t.clientY - tapY ) < 30 ) { tap = 0; zoomReset(); return; }
			tap = now; tapX = t.clientX; tapY = t.clientY;
		}, { passive: true } );
		tr.addEventListener( 'dblclick', function () { if ( zm ) { zoomReset(); } } );
	}
	window.addEventListener( 'popstate', function () {
		if ( zm && zm.hist && ! ( history.state && history.state.stubliSheet ) ) { zm.hist = false; zoomReset( true ); }
	} );
	document.addEventListener( 'keydown', function ( e ) {
		if ( e.key === 'Escape' && zm && ! me.sheet ) { e.preventDefault(); e.stopPropagation(); zoomReset(); }
	}, true );

	/* ── The conversation under a friend's post, in a sheet (0.68.0, audit items 1 and 7; DESIGN.md §34) ── */
	// Comment opens the app's bottom sheet: the comments their page shows (asked from their site through yours,
	// GET friend/<id>/comments; a muted site is asked too, as its profile shows in full since 0.67.1), yours among them with Delete, and the writing box at the
	// bottom, above the keyboard. Grey rows while it loads; no counts. When their comments can't be read (an older or
	// unreachable Stubli), the box still works and a line says so. The sheet is drawn in its own
	// holder, so the screen under it can be drawn again without losing what you're writing.
	var cs = null;
	function csQuery( it ) {
		var fid = followOf( it );
		if ( ! fid ) { return ''; }
		if ( it.curl ) { return 'friend/' + fid + '/comments?post=' + ( +it.rpost || 0 ) + '&url=' + encodeURIComponent( it.curl ); }
		return /^\d+$/.test( String( it.id ) ) ? 'friend/' + fid + '/comments?item=' + it.id : '';
	}
	function csOpen( it, from ) {
		if ( me.sheet ) { return; }
		cs = me.sheet = { kind: 'cm', it: it, id: String( it.id ), from: from, at: ( location.hash || '#home' ).slice( 1 ), d: null, why: '', busy: true, ask: 0, text: '', msg: '', sending: false };
		sheetCame( cs );
		csDraw( true );
		csLoad();
	}
	function csLoad() {
		var sh = cs, q = csQuery( sh.it );
		if ( ! q ) { sh.busy = false; sh.d = { ok: false, why: 'unknown', comments: [], mine: [] }; csList(); return; }
		sh.busy = true;
		send( 'GET', q, null ).then( function ( r ) {
			if ( cs !== sh ) { return; }
			sh.busy = false; sh.d = r && typeof r === 'object' ? r : { ok: false, why: 'unknown', comments: [], mine: [] }; csList();
		}, function ( e ) {
			if ( cs !== sh ) { return; }
			sh.busy = false; sh.d = { ok: false, why: e && e.code === 'offline' ? 'offline' : 'unreachable', comments: [], mine: [] }; csList();
		} );
	}
	function csHost() { return $( '[data-cms-host]' ); }
	// The whole sheet: drawn when it opens, and again if the screen under it was drawn anew.
	function csDraw( first ) {
		var sh = cs, it = sh.it, who = whoOf( it ), host = csHost();
		if ( ! host ) { root.insertAdjacentHTML( 'beforeend', '<div data-cms-host></div>' ); host = csHost(); }
		host.innerHTML = '<div class="a-sheet-back' + ( first ? '' : ' is-shown' ) + '" data-sheet-close aria-hidden="true"></div>' +
			'<div class="a-sheet a-cms' + ( first ? '' : ' is-shown' ) + '" role="dialog" aria-modal="true" aria-labelledby="a-cms-h" data-sheet>' +
			'<div class="a-sheet-grab" data-sheet-grab aria-hidden="true"></div>' +
			'<div class="a-cms-top"><h2 id="a-cms-h">' + __( 'Comments', 'stubli' ) + '</h2><button type="button" class="a-text-btn" data-sheet-close>' + __( 'Close', 'stubli' ) + '</button></div>' +
			'<div class="a-cms-list" data-cms-list></div>' +
			'<div class="a-cms-box"><label class="sr" for="a-cm-' + esc( sh.id ) + '">' + __( 'Your comment', 'stubli' ) + '</label>' +
			'<textarea id="a-cm-' + esc( sh.id ) + '" class="a-textarea" maxlength="1000" rows="2" placeholder="' + esc( __( 'Say something kind…', 'stubli' ) ) + '">' + esc( sh.text ) + '</textarea>' +
			'<button type="button" class="a-btn" data-send-comment="' + esc( sh.id ) + '"' + ( sh.sending ? ' disabled' : '' ) + '>' + ( sh.sending ? __( 'Sending…', 'stubli' ) : __( 'Send', 'stubli' ) ) + '</button>' +
			'<p class="a-help" data-cm-msg="' + esc( sh.id ) + '" aria-live="polite">' + esc( sh.msg || _f( __( 'It\'s saved on your own site too. If %s follows you, it shows on the post right away; otherwise once %s says OK.', 'stubli' ), who, who ) ) + '</p></div></div>';
		csList();
		$$( '[data-cms-host] [data-sheet-close]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { closeSheet(); } ); } );
		bindSheetDrag();
		var t = $( '#a-cm-' + cssId( sh.id ) );
		t.addEventListener( 'input', function () { sh.text = t.value; } );
		t.addEventListener( 'focus', function () { sh.inBox = true; } );
		t.addEventListener( 'blur', function () { sh.inBox = false; } );
		$( '[data-send-comment]', host ).addEventListener( 'click', csSend );
		host.addEventListener( 'click', csClick );
		host.addEventListener( 'input', csInput );
		if ( first ) {
			var h = $( '.a-cms-top [data-sheet-close]', host ); if ( h ) { h.focus( { preventScroll: true } ); }
			setTimeout( function () { if ( cs === sh ) { sh.shown = true; } }, 0 );
		} else if ( sh.inBox ) { t.focus( { preventScroll: true } ); }
	}
	function cssId( id ) { return String( id ).replace( /[^\w-]/g, '\\$&' ); }
	// The list: grey rows while it loads, then each comment (replies under theirs), yours with Delete.
	function csList() {
		var sh = cs, el = $( '[data-cms-list]' );
		if ( ! sh || ! el ) { return; }
		var d = sh.d, who = whoOf( sh.it );
		if ( sh.busy && ! d ) {
			el.innerHTML = '<div class="a-cms-skel" aria-hidden="true"><span></span><span></span><span></span></div><p class="sr" role="status">' + __( 'Loading…', 'stubli' ) + '</p>';
			return;
		}
		var list = d.comments || [], kids = {}, tops = [];
		list.forEach( function ( c ) { if ( c.parent && list.some( function ( x ) { return x.id === c.parent; } ) ) { ( kids[ c.parent ] = kids[ c.parent ] || [] ).push( c ); } else { tops.push( c ); } } );
		var row = function ( c, reply, waiting ) {
			var name = c.mine ? ( B.name || c.name ) : c.name, k = c.reply || 0;
			var nm = c.fid ? '<a class="a-cms-who" href="#friend/' + c.fid + '"><strong>' + esc( unent( name ) ) + '</strong></a>' : '<strong>' + esc( unent( name ) ) + '</strong>';
			var acts = '', text = '<p class="a-cm-text">' + esc( c.text ) + '</p>';
			if ( k && sh.edit === k ) {
				// Change your comment (0.71.0): the new words go to their Stubli too, marked "Edited".
				text = '<label class="sr" for="a-cms-e-' + k + '">' + __( 'Your comment', 'stubli' ) + '</label><textarea id="a-cms-e-' + k + '" class="a-textarea" rows="3" maxlength="1000" data-cms-etext>' + esc( sh.etext ) + '</textarea>';
				acts = '<div class="a-row"><button type="button" class="a-btn" data-cms-save="' + k + '"' + ( sh.eBusy ? ' disabled' : '' ) + '>' + ( sh.eBusy ? __( 'Saving…', 'stubli' ) : __( 'Save', 'stubli' ) ) + '</button><button type="button" class="a-text-btn" data-cms-edit="' + k + '">' + __( 'Cancel', 'stubli' ) + '</button></div>' +
					( sh.eErr ? '<p class="a-help" role="alert">' + esc( sh.eErr ) + '</p>' : '' );
			} else if ( k && sh.ask === k ) {
				acts = '<div class="a-cm-sure"><p><strong>' + __( 'Delete this comment?', 'stubli' ) + '</strong></p><div class="a-row"><button type="button" class="a-btn a-danger" data-cms-del-yes="' + k + '"' + ( sh.delBusy ? ' disabled' : '' ) + '>' + ( sh.delBusy ? __( 'Deleting…', 'stubli' ) : __( 'Delete comment', 'stubli' ) ) + '</button><button type="button" class="a-text-btn" data-cms-del="' + k + '">' + __( 'Keep it', 'stubli' ) + '</button></div></div>';
			} else if ( k ) {
				acts = '<span class="a-cm-acts"><button type="button" class="a-text-btn" data-cms-edit="' + k + '">' + __( 'Edit', 'stubli' ) + '</button><button type="button" class="a-text-btn a-danger-text" data-cms-del="' + k + '">' + __( 'Delete', 'stubli' ) + '</button></span>';
			}
			return '<div class="a-cm' + ( reply ? ' is-reply' : '' ) + '">' + face( c.mine ? ( ( me.p && me.p.avatar ) || c.avatar ) : c.avatar, name, 32 ) +
				'<div><p class="a-cm-meta">' + nm + ' <span class="muted">· ' + esc( gentle( c.date ) ) + ( c.edited ? ' · ' + __( 'Edited', 'stubli' ) : '' ) + '</span></p>' + text +
				( waiting ? '<p class="muted small a-cms-wait">' + esc( _f( __( 'Waiting for %s\'s OK', 'stubli' ), who ) ) + '</p>' : '' ) + acts + '</div></div>';
		};
		var html = tops.map( function ( c ) { return row( c, false ) + ( kids[ c.id ] || [] ).map( function ( r ) { return row( r, true ); } ).join( '' ); } ).join( '' );
		// Yours that their page doesn't show (yet): only you see them here.
		html += ( d.mine || [] ).map( function ( m ) { return row( { mine: true, name: B.name || '', avatar: '', text: m.text, date: m.date, edited: m.edited, reply: m.reply }, false, d.ok ); } ).join( '' );
		var line = d.ok ? '' : d.why === 'offline' ? __( 'No connection right now. Try again when you\'re back online.', 'stubli' ) : d.why === 'unreachable' ? __( 'Their site couldn\'t be reached just now. Try again in a little while.', 'stubli' ) : _f( __( '%s\'s comments can\'t be shown here yet.', 'stubli' ), who );
		el.innerHTML = ( line ? '<p class="a-help a-cms-why">' + esc( line ) + '</p>' : '' ) + ( html || ( d.ok ? '<p class="muted a-cms-none">' + __( 'No comments yet.', 'stubli' ) + '</p>' : '' ) ) +
			( sh.delMsg ? '<p class="a-help" role="status">' + esc( sh.delMsg ) + '</p>' : '' );
	}
	function csClick( e ) {
		var sh = cs, t = e.target && e.target.closest ? e.target.closest( '[data-cms-del], [data-cms-del-yes], [data-cms-edit], [data-cms-save]' ) : null;
		if ( ! sh || ! t ) { return; }
		if ( t.hasAttribute( 'data-cms-edit' ) ) {
			var ek = +t.dataset.cmsEdit, was = csMineRow( sh, ek );
			sh.edit = sh.edit === ek ? 0 : ek; sh.ask = 0; sh.delMsg = ''; sh.eErr = ''; sh.etext = was ? was.text : '';
			csList();
			var ta = $( '#a-cms-e-' + ek ); if ( ta ) { ta.focus( { preventScroll: true } ); ta.setSelectionRange( ta.value.length, ta.value.length ); } else { var eb = $( '[data-cms-edit="' + ek + '"]' ); if ( eb ) { eb.focus( { preventScroll: true } ); } }
			return;
		}
		if ( t.hasAttribute( 'data-cms-save' ) ) {
			var sk = +t.dataset.cmsSave, v = ( sh.etext || '' ).trim();
			if ( ! v ) { sh.eErr = __( 'Write a few words first, or delete the comment instead.', 'stubli' ); csList(); return; }
			sh.eBusy = true; csList();
			send( 'POST', 'replies/' + sk, { text: v } ).then( function ( r ) {
				if ( cs !== sh ) { return; }
				sh.eBusy = false; sh.edit = 0;
				var put = function ( x ) { if ( x.reply === sk ) { x.text = r.text; x.edited = r.edited; } };
				( sh.d.comments || [] ).forEach( put ); ( sh.d.mine || [] ).forEach( put );
				var who = whoOf( sh.it );
				sh.delMsg = r.status === 'sent' ? _f( __( 'Saved. %s\'s Stubli has the new words too.', 'stubli' ), who ) : r.status === 'paused' ? _f( __( 'Saved. %s is taking a break, so the new words reach %s\'s Stubli once %s is back.', 'stubli' ), who, who, who ) : _f( __( 'Saved on your site. %s\'s Stubli didn\'t answer just now, so Stubli will keep trying for a week.', 'stubli' ), who );
				csList();
			}, function ( er ) { if ( cs !== sh ) { return; } sh.eBusy = false; sh.eErr = ( er && er.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); csList(); } );
			return;
		}
		if ( t.hasAttribute( 'data-cms-del' ) ) {
			var k = +t.dataset.cmsDel; sh.ask = sh.ask === k ? 0 : k; sh.delMsg = ''; csList();
			var f = $( sh.ask ? '[data-cms-del-yes="' + k + '"]' : '[data-cms-del="' + k + '"]' ); if ( f ) { f.focus( { preventScroll: true } ); }
			return;
		}
		var id = +t.dataset.cmsDelYes; sh.delBusy = true; csList();
		send( 'DELETE', 'replies/' + id, null ).then( function () {
			if ( cs !== sh ) { return; }
			sh.delBusy = false; sh.ask = 0; sh.delMsg = __( 'Deleted.', 'stubli' );
			sh.d.comments = ( sh.d.comments || [] ).filter( function ( c ) { return c.reply !== id; } );
			sh.d.mine = ( sh.d.mine || [] ).filter( function ( m ) { return m.reply !== id; } );
			sh.it.my_comments = Math.max( 0, ( sh.it.my_comments || 0 ) - 1 );
			csList(); var top = $( '.a-cms-top [data-sheet-close]' ); if ( top ) { top.focus( { preventScroll: true } ); }
		}, function ( er ) { if ( cs !== sh ) { return; } sh.delBusy = false; sh.delMsg = ( er && er.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); csList(); } );
	}
	function csInput( ev ) { if ( cs && ev.target && ev.target.hasAttribute && ev.target.hasAttribute( 'data-cms-etext' ) ) { cs.etext = ev.target.value; } }
	// Your comment with this page number on your site, as the sheet shows it.
	function csMineRow( sh, k ) {
		var all = ( sh.d.comments || [] ).concat( sh.d.mine || [] );
		return all.filter( function ( x ) { return x.reply === k; } )[ 0 ] || null;
	}
	function csSend() {
		var sh = cs, it = sh.it, id = sh.id, t = $( '#a-cm-' + cssId( id ) ), b = $( '[data-send-comment]' ), m = $( '[data-cm-msg]' );
		if ( ! t.value.trim() ) { t.focus(); return; }
		sh.sending = true; b.disabled = true; b.textContent = __( 'Sending…', 'stubli' );
		// A friend's post that Home doesn't have (0.67.0): commented on by its address, as from their website.
		( it.curl ? send( 'POST', 'comments', { url: it.curl, text: t.value.trim() } ) : send( 'POST', 'items/' + id + '/comments', { text: t.value.trim() } ) ).then( function ( r ) {
			it.my_comments = ( it.my_comments || 0 ) + 1;
			feed.items.forEach( function ( x ) { if ( x !== it && String( x.id ) === id ) { x.my_comments = ( x.my_comments || 0 ) + 1; } } );
			var who = whoOf( it ), msg = r && r.status === 'paused' ? _f( __( 'Saved. %s is taking a break, so Stubli will keep sending it and it shows once %s is back.', 'stubli' ), who, who ) : r && r.status === 'not_sent' ? _f( __( 'Saved on your site. %s didn\'t answer just now, so Stubli will keep trying for a week.', 'stubli' ), who ) : __( 'Sent. Thank you.', 'stubli' );
			// Under the post too, as before: "You commented" and how it went.
			var acts = $( '[data-item="' + cssId( id ) + '"] .a-item-acts' );
			if ( acts ) {
				if ( ! acts.querySelector( '.muted.small' ) ) { acts.querySelector( '[data-comment]' ).insertAdjacentHTML( 'afterend', '<span class="muted small">' + __( 'You commented', 'stubli' ) + '</span>' ); }
				var was = acts.parentNode.querySelector( ':scope > .a-help[role="status"]' ); if ( was ) { was.remove(); }
				acts.insertAdjacentHTML( 'afterend', '<p class="a-help" role="status">' + esc( msg ) + '</p>' );
			}
			if ( cs !== sh ) { return; }
			sh.sending = false; sh.text = ''; sh.msg = msg; t.value = ''; b.disabled = false; b.textContent = __( 'Send', 'stubli' ); m.textContent = msg;
			csLoad();
		}, function ( e ) {
			if ( cs !== sh ) { return; }
			sh.sending = false; b.disabled = false; b.textContent = __( 'Send', 'stubli' ); m.textContent = ( e && e.message ) || __( 'Couldn\'t send that. Try again.', 'stubli' );
		} );
	}
	// The screen under the sheet was drawn anew (a refresh): the sheet comes back as it was.
	if ( window.MutationObserver ) { new MutationObserver( function () { if ( cs && me.sheet === cs && ! cs.closing && ! csHost() && ( location.hash || '#home' ).slice( 1 ) === cs.at ) { csDraw( false ); } } ).observe( root, { childList: true } ); }
	function csGone( sh ) {
		if ( cs === sh ) { cs = null; }
		var h = csHost(); if ( h ) { h.remove(); }
		var from = sh.from && $( sh.from ); if ( from ) { from.focus( { preventScroll: true } ); }
	}

	/* ── A friend's page in the app (0.63.0; 0.67.0: their whole profile, DESIGN.md §32) ── */
	// Someone you follow, as their own website shows them (Celestine 19 Dec: "their actual profile (like on their
	// website) should be represented, it should not be simplified in any way"): cover, picture, name, address,
	// Following ⌄ and Write, bio, link in bio, their cards, then their tabs: collections (their order, pins, shapes),
	// Journal, Guest book, Favourites and Library. Asked from their site through yours (GET friend/<id>/live and
	// friend/<id>/tab); what Home already keeps (GET friend/<id>) opens the page at once. A tab their Stubli can't give
	// yet (an older version) or that can't be reached shows a link to that part of their site. Like Instagram, the bar is
	// hidden here; Back returns to where you were. Anyone you don't follow keeps the link to their website.
	var fr = { id: 0, d: null, busy: 0, err: '', from: '#home', photoBack: '', fresh: false, ask: 0, askBusy: false, askMsg: '', live: null, liveBusy: 0, tab: '', tabs: {}, shapes: {}, menu: false, ci: 0, topic: 0, week: false, jall: false, gb: null, lkind: '' };
	// A friend's page opens at once (0.68.0, audit item 19; DESIGN.md §34), like Instagram. The last pages you opened
	// stay in memory for this visit (never stored on the phone, so they go when you sign out or close the app, like
	// everything else that isn't Home's feed): opened again, or reached with Back, they show at once and are checked
	// with your site quietly behind. Touching a name or picture (pointerdown) already asks for the page, their profile
	// and the first tab, so most of it has arrived by the time the finger lifts. Each ask is shared: the screen joins
	// one that is on its way instead of asking twice. Unfollowing them forgets them.
	var frMem = {}, frGot = {};
	function frGet( path ) {
		var g = frGot[ path ];
		if ( g && ( g.p || Date.now() - g.t < 15000 ) ) { return g.p || Promise.resolve( g.r ); }
		g = frGot[ path ] = { p: null, r: null, t: 0 };
		g.p = send( 'GET', path, null ).then( function ( r ) { g.p = null; g.r = r; g.t = Date.now(); return r; }, function ( e ) { if ( frGot[ path ] === g ) { delete frGot[ path ]; } throw e; } );
		return g.p;
	}
	function frUsed( path ) { var g = frGot[ path ]; if ( g && ! g.p ) { delete frGot[ path ]; } }
	function frForget( fid ) {
		delete frMem[ fid ];
		Object.keys( frGot ).forEach( function ( k ) { if ( k === 'friend/' + fid || k.indexOf( 'friend/' + fid + '/' ) === 0 ) { delete frGot[ k ]; } } );
	}
	function frKeep( fid ) {
		if ( ! fr.d || ! fr.live || fr.id !== fid || /^(offline|unreachable)$/.test( fr.live.why ) ) { return; }
		var m = frMem[ fid ];
		frMem[ fid ] = { d: fr.d, live: fr.live, tabs: fr.tabs, shapes: fr.shapes, t: m && m.live === fr.live ? m.t : ( fr.liveT || Date.now() ) };
		var ks = Object.keys( frMem );
		if ( ks.length > 12 ) { ks.sort( function ( a, b ) { return frMem[ a ].t - frMem[ b ].t; } ); delete frMem[ ks[ 0 ] ]; }
	}
	function frFirstKey( L ) {
		var pg = L && L.page;
		if ( ! pg ) { return ''; }
		return pg.all ? 'all' : ( pg.collections && pg.collections[ 0 ] ? 'c' + pg.collections[ 0 ].id : 'journal' );
	}
	function frPre( fid ) {
		var m = frMem[ fid ];
		if ( ( m && Date.now() - m.t < 120000 ) || ( fr.id === fid && fr.d && fr.live ) ) { return; }
		frGet( 'friend/' + fid ).catch( function () {} );
		frGet( 'friend/' + fid + '/live' ).then( function ( L ) {
			var k = L && typeof L === 'object' && ! L.why ? frFirstKey( L ) : '';
			if ( k ) { frGet( 'friend/' + fid + '/tab?key=' + encodeURIComponent( k ) + '&page=1' ).catch( function () {} ); }
		}, function () {} );
	}
	// Photos in a grid or a post fade in once they've arrived, on the grey of the room kept for them (CSS: .a-fade).
	// Already there (from the browser's cache) when drawn: shown at once, without fading.
	function imgIn( e ) { var i = e.target; if ( i && i.tagName === 'IMG' && i.classList ) { i.classList.add( 'is-in' ); } }
	document.addEventListener( 'load', imgIn, true );
	// A steady screen (0.74.0, iPhone audit): every screen is drawn afresh, which made each photo, avatar and thumbnail a
	// new picture that started grey and faded in, on every Back, tab change, closed sheet or closed question, even photos
	// shown a moment before (on an iPhone, for one to three seconds). Now the pictures already shown are kept: when a
	// screen is drawn, each picture that was on screen or was shown lately (by its address) is put back in place of the
	// new one, already loaded, so it shows at once and keeps its height, and the place you scrolled to stays put.
	var keptImgs = [], KEEP_IMGS = 300;
	( function () {
		var d = Object.getOwnPropertyDescriptor( Element.prototype, 'innerHTML' );
		if ( ! d || ! d.set || ! d.get || ! root ) { return; }
		var ok = function ( i ) { var u = i.getAttribute( 'src' ) || ''; return u && ! /^(blob|data):/.test( u ) && i.complete && i.naturalWidth > 0; };
		Object.defineProperty( Element.prototype, 'innerHTML', { configurable: true, enumerable: d.enumerable, get: d.get, set: function ( v ) {
			var mine = this === root || root.contains( this );
			if ( mine ) {
				Array.prototype.forEach.call( this.querySelectorAll( 'img' ), function ( i ) { if ( ok( i ) && keptImgs.indexOf( i ) < 0 ) { keptImgs.push( i ); } } );
				if ( keptImgs.length > KEEP_IMGS ) { keptImgs.splice( 0, keptImgs.length - KEEP_IMGS ); }
			}
			d.set.call( this, v );
			if ( ! mine || ! keptImgs.length ) { return; }
			Array.prototype.forEach.call( this.querySelectorAll( 'img' ), function ( n ) {
				var u = n.getAttribute( 'src' ), k = -1;
				for ( var j = keptImgs.length - 1; j >= 0; j-- ) { if ( keptImgs[ j ].getAttribute( 'src' ) === u && ! keptImgs[ j ].isConnected ) { k = j; break; } }
				if ( k < 0 ) { return; }
				var o = keptImgs.splice( k, 1 )[ 0 ];
				// The kept picture takes the new one's words and marks (alt, class, size), never a new address.
				Array.prototype.slice.call( o.attributes ).forEach( function ( at ) { if ( at.name !== 'src' && ! n.hasAttribute( at.name ) ) { o.removeAttribute( at.name ); } } );
				Array.prototype.forEach.call( n.attributes, function ( at ) { if ( at.name !== 'src' && o.getAttribute( at.name ) !== at.value ) { o.setAttribute( at.name, at.value ); } } );
				o.classList.add( 'is-in', 'is-now' );
				n.parentNode.replaceChild( o, n );
			} );
		} } );
	}() );
	document.addEventListener( 'error', imgIn, true );
	// An entry's photo that can't be loaded gives way to its small one, not the browser's broken picture mark (0.86.1).
	document.addEventListener( 'error', function ( e ) {
		var i = e.target, u = i && i.tagName === 'IMG' && i.getAttribute( 'data-under' );
		if ( ! u ) { return; }
		i.removeAttribute( 'data-under' ); i.removeAttribute( 'srcset' ); i.removeAttribute( 'sizes' ); i.src = u;
	}, true );
	// A photo opened from a grid (0.74.0, iPhone audit) shows its small picture at once, in the room kept for it, until
	// the large one has come; before, it started grey.
	var gridPic = { h: '', src: '' };
	function gridPicNote( e ) {
		var a = e.target && e.target.closest ? e.target.closest( 'a[href^="#friend/"], a[href^="#post/"]' ) : null, i = a && a.querySelector( 'img' );
		if ( i && i.complete && i.naturalWidth && /^#(friend\/\d+\/[pj]?\d+|post\/\d+)$/.test( a.getAttribute( 'href' ) ) ) { gridPic = { h: a.getAttribute( 'href' ), src: i.currentSrc || i.src }; }
	}
	document.addEventListener( 'pointerdown', gridPicNote, { capture: true, passive: true } );
	document.addEventListener( 'click', gridPicNote, true );
	function gridPicShow() {
		if ( ! gridPic.src || location.hash !== gridPic.h ) { return; }
		var ph = $( '#main .a-photos' ), first = $( '#main .a-track > img' );
		if ( ph && first ) {
			if ( ph.querySelector( '.a-pic-under' ) || first.classList.contains( 'is-in' ) || ph.classList.contains( 'has-note' ) ) { return; }
			var u = document.createElement( 'img' ); u.className = 'a-pic-under'; u.alt = ''; u.setAttribute( 'aria-hidden', 'true' ); u.src = gridPic.src;
			ph.insertBefore( u, ph.firstChild ); ph.classList.add( 'has-under' ); return;
		}
		var sk = $( '#main > .a-fr-skel' );
		if ( sk && ! sk.querySelector( 'img' ) ) { var w = document.createElement( 'img' ); w.className = 'a-pic-under'; w.alt = ''; w.src = gridPic.src; sk.appendChild( w ); }
	}
	new MutationObserver( function () {
		$$( '.a-fr-grid img:not(.is-in), .a-mine-grid img:not(.is-in), .a-track img:not(.is-in), .a-prof-cover img:not(.is-in)' ).forEach( function ( i ) { if ( i.complete && i.naturalWidth ) { i.classList.add( 'is-in', 'is-now' ); } } );
		gridPicShow();
	} ).observe( root, { childList: true, subtree: true } );
	document.addEventListener( 'pointerdown', function ( e ) {
		var a = e.target && e.target.closest ? e.target.closest( 'a[href^="#friend/"]' ) : null, m = a && /^#friend\/(\d+)$/.exec( a.getAttribute( 'href' ) );
		if ( m ) { frPre( +m[ 1 ] ); }
	}, { capture: true, passive: true } );
	function frHas( x, fid ) { return x && ! x.gone && +x.follow === fid && !! ( x.image || ( x.images && x.images.length ) ); }
	// While it loads: what Home already shows of them, so the page opens at once.
	function frSeed( fid ) {
		var f = ( pp.list || [] ).concat( feed.follows || [] ).filter( function ( x ) { return +x.id === fid; } )[ 0 ];
		var its = feed.items.filter( function ( x ) { return frHas( x, fid ); } ), a = ( its[ 0 ] && its[ 0 ].author ) || {};
		if ( ! f && ! its.length ) { return null; }
		var site = ( f && f.site_url ) || a.url || '';
		return { id: fid, name: ( f && f.name ) || a.name || '', address: hostOf( site ), avatar: ( f && f.avatar_url ) || a.avatar || '', bio: '', site_url: site, items: its, early: true };
	}
	// Following ⌄ and Write on a friend's page (0.66.0, audit M3): Following asks the same quiet Unfollow question as
	// Home's ⋯; Write opens a letter to them, like People's Write.
	function frActs( d, fid, name, part ) {
		var o = originOf( d.site_url ), ask = fr.ask === fid;
		// Beside the name on their card, as on their page (0.86.0): a round envelope, then Following. What they open is under the card.
		return part === 'btns' ? '<span class="a-fr-acts">' + ( o ? '<a class="a-prof-mail" href="#letters/' + encodeURIComponent( o ) + '" aria-label="' + esc( _f( __( 'Write to %s', 'stubli' ), name ) ) + '" title="' + esc( _f( __( 'Write to %s', 'stubli' ), name ) ) + '">' + icon( 'mail', 20 ) + '</a>' : '' ) +
			'<button type="button" class="a-fr-state" data-fr-following aria-expanded="' + ( ask ? 'true' : 'false' ) + '"><span>' + __( 'Following', 'stubli' ) + icon( 'down', 16 ) + '</span></button></span>' :
			( ask ? '<div class="a-item-ask a-fr-ask" data-fr-ask><p><strong>' + esc( _f( __( 'Unfollow %s?', 'stubli' ), name ) ) + '</strong></p><p class="muted small">' + esc( _f( __( '%s\'s posts leave your Home, and friends only posts stop. Nobody is told.', 'stubli' ), name ) ) + '</p>' +
				'<div class="a-actions"><button type="button" class="a-btn" data-fr-keep>' + __( 'Keep following', 'stubli' ) + '</button><button type="button" class="a-btn quiet" data-fr-unfollow' + ( fr.askBusy ? ' disabled' : '' ) + '>' + ( fr.askBusy ? __( 'Unfollowing…', 'stubli' ) : __( 'Unfollow', 'stubli' ) ) + '</button></div>' +
				( d.muted ? '' : '<p class="muted small a-mute-line">' + esc( _f( __( 'Or mute %s: you keep following, and %s\'s posts leave your Home.', 'stubli' ), name, name ) ) + ' <button type="button" class="a-btn quiet" data-fr-mute' + ( fr.askBusy ? ' disabled' : '' ) + '>' + __( 'Mute', 'stubli' ) + '<span class="sr"> ' + esc( name ) + '</span></button></p>' ) +
				( fr.askMsg ? '<p class="a-help" role="alert">' + esc( fr.askMsg ) + '</p>' : '' ) + '</div>' : '' ) +
			// Muted (0.67.1, audit B3): said on their page, with Unmute; their posts still show here.
			( d.muted ? '<p class="a-help a-fr-muted" role="status">' + esc( _f( __( 'Muted: %s\'s posts stay out of your Home.', 'stubli' ), name ) ) + ' <button type="button" class="a-text-btn" data-fr-unmute' + ( fr.askBusy ? ' disabled' : '' ) + '>' + __( 'Unmute', 'stubli' ) + '<span class="sr"> ' + esc( name ) + '</span></button></p>' : '' );
	}
	function bindFrActs( fid, name, back ) {
		var stay = function ( sel ) { frRedraw( fid ); var f = sel && $( sel ); if ( f ) { f.focus( { preventScroll: true } ); } };
		var fo = $( '[data-fr-following]' ); if ( fo ) { fo.addEventListener( 'click', function () { fr.ask = fr.ask === fid ? 0 : fid; fr.askMsg = ''; stay( fr.ask ? '[data-fr-keep]' : '[data-fr-following]' ); } ); }
		[ [ '[data-fr-mute]', true ], [ '[data-fr-unmute]', false ] ].forEach( function ( m ) {
			var b = $( m[ 0 ] ); if ( ! b ) { return; }
			b.addEventListener( 'click', function () {
				fr.askBusy = true; fr.askMsg = ''; stay();
				setMuted( fid, m[ 1 ] ).then( function () {
					fr.ask = 0; fr.askBusy = false; stay( '[data-fr-following]' );
					toast( m[ 1 ] ? _f( __( 'You muted %s. Nobody is told.', 'stubli' ), name ) : _f( __( 'Unmuted %s.', 'stubli' ), name ) );
				}, function ( e ) { fr.askBusy = false; fr.askMsg = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); stay(); } );
			} );
		} );
		var kp = $( '[data-fr-keep]' ); if ( kp ) { kp.addEventListener( 'click', function () { fr.ask = 0; fr.askMsg = ''; stay( '[data-fr-following]' ); } ); }
		var un = $( '[data-fr-unfollow]' ); if ( un ) { un.addEventListener( 'click', function () {
			var o = originOf( fr.d && fr.d.site_url );
			fr.askBusy = true; fr.askMsg = ''; stay();
			send( 'DELETE', 'follows/' + fid, null ).then( function () {
				// Their posts leave Home, as with Home's Unfollow; then back to where the page was opened.
				feed.items = feed.items.filter( function ( x ) { return ! ( +x.follow === fid || ( o && originOf( x.author && x.author.url ) === o ) ); } );
				feed.follows = ( feed.follows || [] ).filter( function ( x ) { return +x.id !== fid; } );
				pp.list = ( pp.list || [] ).filter( function ( x ) { return +x.id !== fid; } ); pp.loaded = false;
				store.set( FEED_KEY, JSON.stringify( feed.items.filter( function ( x ) { return ! x.gone; } ).slice( 0, 20 ) ) );
				frForget( fid ); fr.ask = 0; fr.askBusy = false; fr.d = null; fr.id = 0; fr.live = null; fr.tabs = {};
				Object.keys( tm.st ).forEach( function ( t ) { tm.st[ t ] = tm.st[ t ].filter( function ( x ) { return ! new RegExp( '^friend/' + fid + '(/|$)' ).test( x.h ); } ); } ); tmSave();
				navBack( back );
				toast( _f( __( 'You no longer follow %s.', 'stubli' ), name ) );
			}, function ( e ) { fr.askBusy = false; fr.askMsg = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); stay(); } );
		} ); }
		// ⋯: their own website (↗, a new tab), and Unfollow.
		var mo = $( '[data-fr-menu]' ); if ( mo ) { mo.addEventListener( 'click', function () { fr.menu = ! fr.menu; stay( fr.menu ? '.a-fr-menu a, .a-fr-menu button' : '[data-fr-menu]' ); } ); }
		var mu = $( '[data-fr-menu-unfollow]' ); if ( mu ) { mu.addEventListener( 'click', function () { fr.menu = false; fr.ask = fid; fr.askMsg = ''; stay( '[data-fr-keep]' ); } ); }
		$$( '.a-fr-menu a' ).forEach( function ( ml ) { ml.addEventListener( 'click', function () { fr.menu = false; setTimeout( function () { frRedraw( fid ); }, 0 ); } ); } );
	}
	// A post's ⋯ menu (0.74.0) closes on Escape or a tap anywhere else, as a menu does.
	function itemMenuClose( focus ) {
		var id = feed.menu; if ( ! id ) { return; }
		// Taken away in place, not redrawn, so a tap elsewhere still reaches what it was on.
		feed.menu = ''; feed.askMsg = '';
		var m = $( '[data-item-menu]' ); if ( m ) { m.parentNode.removeChild( m ); }
		var b = $( '[data-item-more="' + id + '"]' ); if ( b ) { b.setAttribute( 'aria-expanded', 'false' ); if ( focus ) { b.focus( { preventScroll: true } ); } }
	}
	document.addEventListener( 'keydown', function ( e ) { if ( e.key === 'Escape' && feed.menu ) { itemMenuClose( true ); } } );
	// Following's ⋯ (0.78.0): Escape or a tap elsewhere closes it, as in Home.
	function peopleMenuClose( back ) {
		var id = pp.menu; if ( ! id ) { return; }
		pp.menu = 0; var m = $( '[data-people-menu]' ); if ( m ) { m.parentNode.removeChild( m ); }
		var b = $( '[data-people-more="' + id + '"]' ); if ( b ) { b.setAttribute( 'aria-expanded', 'false' ); if ( back ) { b.focus( { preventScroll: true } ); } }
	}
	document.addEventListener( 'keydown', function ( e ) { if ( e.key === 'Escape' && pp.menu ) { peopleMenuClose( true ); } } );
	document.addEventListener( 'pointerdown', function ( e ) { if ( pp.menu && e.target && e.target.closest && ! e.target.closest( '[data-people-menu], [data-people-more]' ) ) { peopleMenuClose( false ); } }, true );
	document.addEventListener( 'click', function ( e ) {
		if ( feed.menu && e.target && e.target.closest && ! e.target.closest( '[data-item-menu], [data-item-more]' ) ) { itemMenuClose( false ); }
	}, true );
	document.addEventListener( 'keydown', function ( e ) {
		if ( e.key === 'Escape' && fr.menu && /^#friend\//.test( location.hash ) ) { fr.menu = false; frRedraw( fr.id ); var b = $( '[data-fr-menu]' ); if ( b ) { b.focus( { preventScroll: true } ); } }
	} );
	/* ── Your own post, to look at (0.66.0, audit M5) ── */
	// Tapping your photo on You (or Latest, or a comment in What's new) shows the post the way a friend's photo shows;
	// ⋯ opens the photo sheet with Edit post, Pin and Comments. Edit is no longer what a tap does.
	// Since 0.68.0 (audit item 2): the post you tapped first, then your next posts on that tab of You, in its order, as
	// you scroll, like Instagram's "Posts". Each post is asked for when it comes near (mine/<id>), and kept for the session.
	var op = { id: 0, c: {}, run: null };
	function postShape( d ) {
		return { id: d.id, author: { name: B.name || '', url: B.home, avatar: ( me.p && me.p.avatar ) || '' }, published: d.date, permalink: d.url,
			images: ( d.photos || [] ).map( function ( ph, k ) { var g = ! k && mine.items.filter( function ( i ) { return +i.id === +d.id; } )[ 0 ]; return { url: ph.src || ph.url, alt: ph.alt || '', tile: ( g && g.thumb ) || '' }; } ),
			caption_html: esc( d.caption || '' ).replace( /\n/g, '<br>' ), content_note: d.note || '', audience: d.audience || '', my_comments: 0 };
	}
	// The photo posts on the tab of You you're on, in its order (pins first where your page puts them first).
	function youList() {
		var own = me.coll && ( mine.more || mine.page > 1 ) ? mine.by[ me.coll ] : null;
		var list = ( own ? own.items.slice() : mine.items.filter( function ( i ) { return ! me.coll || i.coll === me.coll; } ) );
		return youOrder( list ).filter( function ( i ) { return i.kind !== 'entry' && i.kind !== 'blog'; } );
	}
	// Your posts from the one you tapped on You onwards; only that one when it was opened from anywhere else.
	function postRun( id ) {
		var prev = navKey( nav.h[ tm.idx - 1 ] || tmPrev() );
		if ( prev !== 'you' || ! mine.loaded ) { return { ids: [ id ], grid: false }; }
		var ids = youList().map( function ( i ) { return i.id; } ), at = ids.indexOf( id );
		return at < 0 ? { ids: [ id ], grid: false } : { ids: ids.slice( at ), grid: true };
	}
	function opGet( id ) {
		var c = op.c[ id ] = op.c[ id ] || { d: null, err: '', loading: false };
		if ( c.d || c.err || c.loading ) { return c; }
		c.loading = true;
		send( 'GET', 'mine/' + id, null ).then( function ( d ) { c.loading = false; c.d = d; opDraw( id ); }, function ( e ) {
			c.loading = false;
			if ( op.id === id && location.hash === '#post/' + id && e.code !== 'offline' && tmGone() ) { return; }
			c.err = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); opDraw( id );
		} );
		return c;
	}
	function opDraw( id ) {
		if ( location.hash !== '#post/' + op.id || ! op.run || op.run.ids.indexOf( id ) < 0 ) { return; }
		var y = window.scrollY; viewPost( op.id ); if ( ! scr.pending ) { scrTo( y ); } scrRestore();
	}
	var opSeen = null;
	function viewPost( id ) {
		if ( op.id !== id ) { if ( ! op.id ) { op.c = {}; } op.id = id; op.run = postRun( id ); }
		var first = opGet( id ), run = op.run, shown = [], wait = 0;
		// Drawn up to the first post that hasn't come yet; a post that can't be had (deleted since) is left out.
		for ( var k = 0; k < run.ids.length; k++ ) {
			var c = k ? op.c[ run.ids[ k ] ] : first;
			if ( k && c && c.err ) { continue; }
			if ( ! c || ! c.d ) { wait = run.ids[ k ]; break; }
			shown.push( postShape( c.d ) );
		}
		var back = tmPrev() || ( TABS.indexOf( tm.cur ) > -1 ? '#' + tm.cur : '#you' );
		var head = '<header class="a-head a-fr-top"><a class="a-text-btn" href="' + esc( back ) + '" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + '</a>' + postsTitle( run.grid ? __( 'Posts', 'stubli' ) : '', B.name || '' ) + '<span></span></header>';
		root.innerHTML = head + '<main class="a-main a-fr a-fr-one" id="main">' +
			( first.err ? '<div class="a-notice" role="alert"><p>' + esc( first.err ) + '</p><button type="button" class="a-btn quiet" data-post-retry>' + __( 'Try again', 'stubli' ) + '</button></div>' : '' ) +
			shown.map( function ( s ) { return item( s, { page: true, own: true, fold: 3 } ); } ).join( '' ) +
			( first.err ? '' : wait ? '<div class="a-fr-skel" aria-hidden="true" data-post-wait="' + wait + '"></div>' + ( shown.length ? '' : '<p class="sr" role="status">' + __( 'Loading…', 'stubli' ) + '</p>' ) : run.grid ? postsEnd() : '' ) +
			'</main>' + ( me.sheet ? sheetHtml() : '' );
		if ( shown.length ) { bindItems( function () { viewPost( id ); }, function () { return shown; } ); }
		$$( '[data-post-more]' ).forEach( function ( pm ) { pm.addEventListener( 'click', function () {
			var pid = +pm.dataset.postMore, pd = op.c[ pid ] && op.c[ pid ].d;
			if ( pd ) { openSheet( pid, '[data-post-more="' + pid + '"]', { id: pid, coll: pd.collection || '', kind: 'photo' } ); }
		} ); } );
		var rt = $( '[data-post-retry]' ); if ( rt ) { rt.addEventListener( 'click', function () { first.err = ''; viewPost( id ); } ); }
		// The next posts are asked for a screen or so before you reach them.
		if ( opSeen ) { opSeen.disconnect(); opSeen = null; }
		var w = $( '[data-post-wait]' );
		if ( w && shown.length ) {
			var go = function () { run.ids.slice( run.ids.indexOf( wait ), run.ids.indexOf( wait ) + 3 ).forEach( opGet ); };
			if ( window.IntersectionObserver ) { opSeen = new IntersectionObserver( function ( es ) { if ( es.some( function ( e ) { return e.isIntersecting; } ) ) { opSeen.disconnect(); opSeen = null; go(); } }, { rootMargin: '0px 0px 1200px 0px' } ); opSeen.observe( w ); } else { go(); }
		}
		bindSheet();
	}
	// "Posts" with whose they are under it (Instagram), or just the name on a post opened on its own.
	function postsTitle( title, name ) {
		return title ? '<h1 class="a-posts-h">' + esc( title ) + '<small class="muted">' + esc( name ) + '</small></h1>' : '<h1>' + esc( name ) + '</h1>';
	}
	function postsEnd() { return '<div class="a-end a-posts-end">' + sky( 28 ) + '<strong>' + __( 'That\'s everything for now', 'stubli' ) + '</strong></div>'; }
	// The phone's Back closes an open sheet first (0.66.0, audit L3): opening it adds a step to history (the same
	// address), so Back removes that step and the sheet with it. Closed any other way, the step is taken back out;
	// a choice in the sheet that opens another screen takes the step's place.
	function sheetCame( sh ) {
		try {
			var st = Object.assign( {}, tmState(), { stubliSheet: 1, stubliIdx: tm.idx + 1 } );
			history.pushState( st, '', location.href ); sh.hist = true;
			navNote( tm.idx + 1, ( location.hash || '#home' ).slice( 1 ), true );
		} catch ( e ) {}
	}
	function sheetGone( sh ) {
		if ( sh && sh.hist ) { sh.hist = false; if ( history.state && history.state.stubliSheet ) { history.back(); } }
	}
	window.addEventListener( 'popstate', function () {
		var sh = me.sheet;
		if ( sh && sh.hist && ! ( history.state && history.state.stubliSheet ) ) { sh.hist = false; closeSheet(); }
	} );
	document.addEventListener( 'click', function ( ev ) {
		var a = ev.target && ev.target.closest ? ev.target.closest( '[data-sheet] a[href^="#"]' ) : null, sh = me.sheet;
		if ( ! a || ! sh || ! sh.hist || ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.shiftKey ) { return; }
		ev.preventDefault(); sh.hist = false;
		nav.rep = tm.idx + 1; location.replace( a.getAttribute( 'href' ) );
	}, true );

	function frRedraw( fid ) {
		var m = /^#friend\/(\d+)(?:\/([pj]?\d+))?$/.exec( location.hash );
		if ( m && +m[ 1 ] === fid ) { var y = window.scrollY; viewFriend( fid, m[ 2 ] || '' ); if ( ! scr.pending ) { scrTo( y ); } scrRestore(); }
	}
	function frLoad( fid ) {
		if ( fr.busy === fid ) { return; }
		fr.busy = fid; fr.err = '';
		if ( ! fr.live ) { frLive( fid ); }
		frGet( 'friend/' + fid ).then( function ( d ) {
			fr.busy = 0; frUsed( 'friend/' + fid );
			if ( fr.id !== fid ) { return; }
			fr.d = d && typeof d === 'object' ? d : { items: [] };
			fr.d.items = Array.isArray( fr.d.items ) ? fr.d.items : [];
			frRedraw( fid );
		}, function ( e ) {
			fr.busy = 0;
			if ( ! ( e && e.code === 'offline' ) ) { frForget( fid ); }
			if ( fr.id !== fid ) { return; }
			// Opened again from its tab, and they're gone (unfollowed, blocked): the tab's start instead.
			if ( ! ( e && e.code === 'offline' ) && /^#friend\//.test( location.hash ) && tmGone() ) { return; }
			fr.err = e && e.code === 'offline' ? __( 'No connection right now. Try again when you\'re back online.', 'stubli' ) : ( ( e && e.message ) || __( 'Something went wrong on the way. Try again in a moment.', 'stubli' ) );
			frRedraw( fid );
		} );
	}
	// Their profile and tabs, asked from their site (0.67.0). why: '' (all there), old (their Stubli is older than 0.67.0),
	// unreachable, offline or muted (you muted them: nothing is asked).
	function frLive( fid ) {
		if ( fr.liveBusy === fid ) { return; }
		fr.liveBusy = fid;
		frGet( 'friend/' + fid + '/live' ).then( function ( r ) {
			fr.liveBusy = 0; frUsed( 'friend/' + fid + '/live' ); if ( fr.id !== fid ) { return; }
			fr.live = r && typeof r === 'object' && ! Array.isArray( r ) && 'why' in r ? r : { why: 'old', page: null, profile: null }; fr.liveT = Date.now();
			frRedraw( fid );
		}, function ( e ) {
			fr.liveBusy = 0; if ( fr.id !== fid ) { return; }
			fr.live = { why: e && e.code === 'offline' ? 'offline' : 'unreachable', page: null, profile: null };
			frRedraw( fid );
		} );
	}
	// The tabs, as on their page: All (when their page has it) and their collections, Journal, then Guest book,
	// Favourites and Library. Without their tabs (an older Stubli, or not reachable): All with Home's posts of them.
	function frTabList() {
		var L = fr.live || {}, pg = L.page, gb = ( pg && pg.guestbook ) || ( L.profile && L.profile.guestbook ) || '', out = [];
		if ( pg ) {
			if ( pg.all ) { out.push( { key: 'all', label: __( 'All', 'stubli' ) } ); }
			( pg.collections || [] ).forEach( function ( c ) { out.push( { key: 'c' + c.id, label: chars( c.label || c.name, TAB_CHARS ), name: c.name, coll: c } ); } );
		} else {
			out.push( { key: 'all', label: __( 'All', 'stubli' ), cached: true } );
		}
		out.push( { key: 'journal', label: __( 'Journal', 'stubli' ), icon: 'book' } );
		out.push( { gap: true } );
		if ( gb || ! pg ) { out.push( { key: 'guestbook', label: __( 'Guest book', 'stubli' ), icon: 'pen', url: gb } ); }
		out.push( { key: 'favourites', label: __( 'Favourites', 'stubli' ), icon: 'heart' } );
		if ( L.library ) { out.push( { key: 'library', label: __( 'Library', 'stubli' ), icon: 'shelf' } ); }
		return out;
	}
	// The tab that shows: the one you chose, else the first, as their page opens.
	function frTabNow( tabs ) {
		var keys = tabs.filter( function ( t ) { return t.key; } ).map( function ( t ) { return t.key; } );
		if ( fr.tab && keys.indexOf( fr.tab ) > -1 ) { return fr.tab; }
		var first = tabs.filter( function ( t ) { return t.key && ! t.icon; } )[ 0 ];
		return first ? first.key : 'journal';
	}
	// That part of their own website, for a tab the app can't show.
	function frTabUrl( key, site ) {
		var base = String( site || '' ).replace( /\/?$/, '/' ), L = fr.live || {};
		if ( key === 'journal' || key === 'favourites' || key === 'library' ) { return base + key + '/'; }
		if ( key === 'guestbook' ) { return ( L.page && L.page.guestbook ) || ( L.profile && L.profile.guestbook ) || base; }
		return base;
	}
	function frOut( url, name, cls ) {
		return /^https?:\/\//.test( url || '' ) ? '<a class="a-btn quiet ' + ( cls || 'a-fr-away' ) + '" href="' + esc( url ) + '" target="_blank" rel="noopener">' + esc( _f( __( 'See %s\'s page', 'stubli' ), name ) ) + ' <span aria-hidden="true">↗</span></a>' : '';
	}
	function frTabLoad( fid, key, more ) {
		var t = fr.tabs[ key ] = fr.tabs[ key ] || { d: null, why: '', busy: false, page: 0 };
		if ( t.busy ) { return; }
		t.busy = true; if ( ! more ) { t.why = ''; }
		var pg = more ? t.page + 1 : 1;
		var path = 'friend/' + fid + '/tab?key=' + encodeURIComponent( key ) + '&page=' + pg;
		// Their guest book's address, so your own entries come back with Edit and Delete (0.71.0).
		if ( key === 'guestbook' ) { var gbu = frTabUrl( 'guestbook', fr.d && fr.d.site_url ); if ( /^https?:\/\//.test( gbu ) ) { path += '&gb=' + encodeURIComponent( gbu ); } }
		var req = key === 'library' ? send( 'GET', 'library/of/' + fid, null ) : pg === 1 ? frGet( path ) : send( 'GET', path, null );
		req.then( function ( r ) {
			t.busy = false; frUsed( path ); if ( fr.id !== fid || fr.tabs[ key ] !== t ) { return; }
			if ( key === 'library' ) { t.d = r && typeof r === 'object' ? r : { on: false }; t.page = 1; }
			else if ( ! r || ! r.ok ) { if ( more ) { t.d.more = false; } else { t.why = ( r && r.why ) || 'old'; } }
			else if ( more && t.d ) { t.page = pg; t.d.more = !! r.more; if ( t.d.items ) { t.d.items = t.d.items.concat( r.items || [] ); } else { t.d.entries = ( t.d.entries || [] ).concat( r.entries || [] ); } }
			else { t.d = r; t.page = pg; }
			frRedraw( fid );
		}, function ( e ) {
			t.busy = false; if ( fr.id !== fid || fr.tabs[ key ] !== t ) { return; }
			if ( more ) { t.d.more = false; } else { t.why = e && e.code === 'offline' ? 'offline' : 'unreachable'; }
			frRedraw( fid );
		} );
	}
	// One quiet mark at a tile's top right, as Instagram's grid has (0.68.0, audit item 9): a pin on a pinned post,
	// else stacked photos on a post with several, else a play sign on a video. The same on You and a friend's page.
	// silent: the tile's own label already says it (You).
	function tileMark( pinned, several, video, silent ) {
		if ( pinned ) { return silent ? '<span class="a-tile-mark a-fr-pin" aria-hidden="true">' + icon( 'pin', 16 ) + '</span>' : '<span class="a-tile-mark a-fr-pin">' + icon( 'pin', 16 ) + '<span class="sr">' + __( 'Pinned', 'stubli' ) + '</span></span>'; }
		if ( several ) { return '<span class="a-tile-mark a-tile-stack" aria-hidden="true">' + icon( 'stack', 16 ) + '</span>'; }
		return video ? '<span class="a-tile-mark a-fr-play" aria-hidden="true">' + icon( 'play', 16 ) + '</span>' : '';
	}
	// The line under each tile, as their page writes it under every tile of a grid (0.69.0, DESIGN.md §35): the month it
	// was posted, as the page's short date ("Dec 2024"), then its name: a post's title (its caption's first eight words),
	// else its first photo's description, else "A photo". A journal entry in a collection says "Journal" with the Journal
	// tab's book instead (0.87.0): its title is on its paper. Never a count.
	// The same on You and a friend's page. Hidden from screen readers: the tile's link is named already.
	function tileCap( iso, name, entry ) {
		var t = Date.parse( iso || '' ), when = t ? new Date( t ).toLocaleDateString( undefined, { month: 'short', year: 'numeric' } ) : '';
		return '<span class="a-tile-cap" aria-hidden="true">' + ( when ? '<span class="muted">' + esc( when ) + '</span> · ' : '' ) + ( entry ? icon( 'book', 15 ) + esc( __( 'Journal', 'stubli' ) ) : esc( unent( name ) || __( 'A photo', 'stubli' ) ) ) + '</span>';
	}
	// A journal entry in a collection is always paper, so it never passes for a photo (0.87.0): its photo inset with its
	// title under it, or its title and first lines. The same as the page's stubli_entry_tile().
	function entryPaper( src, title, words ) {
		return '<span class="a-mine-paper' + ( src ? ' has-pic' : '' ) + '" aria-hidden="true">' + ( src ? '<img src="' + esc( src ) + '" alt="" loading="lazy" decoding="async">' : '' ) +
			( title ? '<b>' + esc( title ) + '</b>' : '' ) + ( src && title ? '' : '<span>' + esc( words || '' ) + '</span>' ) + '</span>';
	}
	// A post's title as WordPress made it from its caption when it was posted: the first eight words (Posts::create).
	function capTitle( text ) {
		var w = String( text || '' ).replace( /<[^>]*>/g, ' ' ).split( /\s+/ ).filter( Boolean );
		return w.length > 8 ? w.slice( 0, 8 ).join( ' ' ) + '…' : w.join( ' ' );
	}
	// Home's posts of them (as before 0.67.0): the All tab when their own tabs can't be asked.
	function frTile( it, fid ) {
		var im = ( it.images && it.images[ 0 ] ) || { url: it.image, alt: '' };
		// The link is named by its picture: the content note when there is one, else the description, else when it was posted.
		var alt = it.content_note || im.alt || gentle( it.published );
		return '<li><a href="#friend/' + fid + '/' + it.id + '"><span class="a-tile-pic"><img src="' + esc( im.url ) + '" alt="' + esc( alt ) + '" loading="lazy" decoding="async"' + ( it.content_note ? ' class="is-noted"' : '' ) + '>' +
			tileMark( false, ( it.images || [] ).length > 1, !! im.video ) +
			( it.audience === 'friends' ? '<span class="a-mine-friends">' + __( 'Friends only', 'stubli' ) + '</span>' : '' ) + '</span>' + tileCap( it.published, capTitle( it.caption ) || im.alt ) + '</a></li>';
	}
	// A post from one of their collections, as their page draws it: its tile, the count of photos or the play sign, the
	// pin, the content note over a blurred tile, and Friends only. A journal entry filed there: its photo or a paper tile.
	function frHref( p, fid ) { return '#friend/' + fid + '/' + ( p.kind === 'entry' ? 'j' + p.id : ( p.item ? p.item : 'p' + p.id ) ); }
	// inJournal: in their Journal tab, where every tile is an entry, it keeps its whole photo and its title.
	function lvTile( p, fid, inJournal ) {
		var im = ( p.images && p.images[ 0 ] ) || {}, src = im.tile || im.url || '';
		var pin = p.pinned ? tileMark( true ) : '';
		if ( p.kind === 'entry' ) {
			var e = p.entry || {};
			if ( ! inJournal ) {
				return '<li><a href="' + frHref( p, fid ) + '" class="a-fr-etile" aria-label="' + esc( _f( __( 'Journal entry: %s', 'stubli' ), e.title || e.excerpt || '' ) ) + '"><span class="a-tile-pic">' + entryPaper( src, e.title, e.excerpt ) + pin + '</span>' + tileCap( p.date, '', true ) + '</a></li>';
			}
			return '<li><a href="' + frHref( p, fid ) + '" class="a-fr-etile" aria-label="' + esc( _f( __( 'Journal entry: %s', 'stubli' ), e.title || e.excerpt || '' ) ) + '">' +
				'<span class="a-tile-pic">' + ( src ? '<img src="' + esc( src ) + '" alt="" loading="lazy" decoding="async">' : '<span class="a-mine-paper" aria-hidden="true">' + ( e.title ? '<b>' + esc( e.title ) + '</b>' : '' ) + '<span>' + esc( e.excerpt || '' ) + '</span></span>' ) +
				'<span class="a-mine-n a-fr-page" aria-hidden="true">' + icon( 'page', 12 ) + '</span>' + pin + '</span>' + tileCap( p.date, e.title || __( 'Journal entry', 'stubli' ) ) + '</a></li>';
		}
		var alt = p.note || im.alt || unent( p.label ) || gentle( p.date );
		return '<li><a href="' + frHref( p, fid ) + '"><span class="a-tile-pic"><img src="' + esc( src ) + '" alt="' + esc( alt ) + '" loading="lazy" decoding="async"' + ( p.note ? ' class="is-noted"' : '' ) + '>' +
			( p.note ? '<span class="a-fr-note" aria-hidden="true">' + esc( p.note ) + '</span>' : '' ) +
			tileMark( p.pinned, p.images.length > 1, !! im.video ) + ( p.friends ? '<span class="a-mine-friends">' + __( 'Friends only', 'stubli' ) + '</span>' : '' ) + '</span>' + tileCap( p.date, p.label || im.alt ) + '</a></li>';
	}
	// How long a friend's page may wait to be drawn whole (0.78.0); and whether it is waiting now.
	var FR_HOLD = 1200;
	function frHolding( fid ) {
		if ( fr.shown || fr.err || fr.id !== fid || Date.now() - ( fr.openAt || 0 ) >= FR_HOLD ) { return false; }
		if ( ! fr.live ) { return fr.liveBusy === fid; }
		if ( fr.live.why ) { return false; }
		var k = fr.tab || frFirstKey( fr.live ), t = k && fr.tabs[ k ];
		if ( ! k || k === 'library' ) { return false; }
		if ( ! t || ( ! t.d && ! t.why ) ) { if ( ! t || ! t.busy ) { frTabLoad( fid, k ); } return true; }
		return false;
	}
	// Journal, Guest book and Favourites have rows, not photos (0.86.1): their places are kept by rows.
	function frSkel( key ) { return /^(journal|guestbook|favourites)$/.test( key || '' ) ? '<div class="a-fr-rows" aria-hidden="true"><span></span><span></span><span></span></div><p class="sr" role="status">' + __( 'Loading…', 'stubli' ) + '</p>' : '<ul class="a-fr-grid has-cap" aria-hidden="true">' + new Array( 7 ).join( '<li><span class="a-tile-pic"></span><span class="a-tile-cap"></span></li>' ) + '</ul><p class="sr" role="status">' + __( 'Loading…', 'stubli' ) + '</p>'; }
	// Their Latest box (0.69.0, and again since 0.86.0): theirs when their Stubli sends it, else the newest post Home has of
	// them, so nothing below moves when theirs comes.
	function frLatest( fid, d ) {
		var pg = fr.live && fr.live.page, lt = pg && pg.latest;
		if ( lt ) {
			var row = function ( p ) { var im = ( p.images && p.images[ 0 ] ) || {}; return { href: frHref( p, fid ), src: im.tile || im.url || '', date: p.date, label: p.label, coll: p.coll, note: p.note }; };
			return latestHtml( ( lt.items || [] )[ 0 ] && row( lt.items[ 0 ] ), ( lt.week || [] ).map( row ), fr.week, lt.week_more && pg.all );
		}
		var h = ( ( d && d.items ) || [] ).filter( function ( x ) { return frHas( x, fid ); } )[ 0 ], hi = h && ( ( h.images && h.images[ 0 ] ) || { url: h.image } );
		return h ? latestHtml( { href: '#friend/' + fid + '/' + h.id, src: hi.url, date: h.published, label: chars( String( h.caption || '' ).replace( /<[^>]*>/g, ' ' ).replace( /\s+/g, ' ' ).trim(), 60 ), note: h.content_note }, [], false, false ) : '';
	}
	// A tab that can't show here: why (only when it couldn't be reached), and that part of their site.
	function frAway( key, t, d, name ) {
		var why = t ? t.why : ( fr.live && fr.live.why );
		var line = why === 'offline' ? __( 'No connection right now. Try again when you\'re back online.', 'stubli' ) : why === 'unreachable' ? __( 'Their site couldn\'t be reached just now. Try again in a little while.', 'stubli' ) : '';
		return ( line ? '<p class="a-help" role="status">' + esc( line ) + '</p><div class="a-actions"><button type="button" class="a-btn quiet" data-fr-tab-retry="' + esc( key ) + '">' + __( 'Try again', 'stubli' ) + '</button></div>' : '' ) +
			'<div class="a-fr-away-wrap">' + frOut( frTabUrl( key, d && d.site_url ), name ) + '</div>';
	}
	// Signing their guest book from the app (0.69.0, DESIGN.md §35): the same route as "Have a Stubli? Sign from your own
	// Stubli" on their page. Your Stubli keeps the entry and sends it to their guest book (POST comments, a Webmention);
	// their site decides, as it does for any entry from another Stubli: at once if they follow you, otherwise after
	// their OK. Their spam checks apply. Writing privately stays a letter (Write).
	function frGbSign( fid, gb, name, d ) {
		var g = fr.gb = fr.gb && fr.gb.fid === fid ? fr.gb : { fid: fid, open: false, text: '', busy: false, done: false, err: '' }, o = originOf( d && d.site_url );
		var rule = esc( _f( __( 'If %1$s follows you, it shows right away. Otherwise it waits for an OK from %1$s.', 'stubli' ), name ) );
		if ( g.done ) { return '<div class="a-notice calm a-fr-gbdone" role="status" tabindex="-1" data-fr-gb-done><p><strong>' + __( 'Sent', 'stubli' ) + '</strong></p><p>' + rule + '</p></div>'; }
		if ( ! g.open ) { return '<div class="a-fr-away-wrap"><button type="button" class="a-btn quiet a-fr-away" data-fr-gb-open aria-expanded="false">' + icon( 'pen', 16 ) + __( 'Sign the guest book', 'stubli' ) + '</button></div>'; }
		return '<form class="a-fr-gbform" data-fr-gb-form novalidate><label class="a-label" for="a-fr-gbt">' + __( 'Your message', 'stubli' ) + '</label>' +
			'<textarea id="a-fr-gbt" class="a-textarea" rows="4" maxlength="1000"' + ( g.err ? ' aria-describedby="a-fr-gberr"' : '' ) + '>' + esc( g.text ) + '</textarea>' +
			'<p class="a-help">' + rule + ' ' + esc( __( 'It\'s saved on your own site too, and you can delete it any time.', 'stubli' ) ) + '</p>' +
			( g.err ? '<p class="a-help" id="a-fr-gberr" role="alert">' + esc( g.err ) + '</p>' : '' ) +
			'<div class="a-actions"><button type="submit" class="a-btn"' + ( g.busy ? ' disabled' : '' ) + '>' + ( g.busy ? __( 'Sending…', 'stubli' ) : __( 'Sign the guest book', 'stubli' ) ) + '</button><button type="button" class="a-btn quiet" data-fr-gb-cancel>' + __( 'Cancel', 'stubli' ) + '</button></div>' +
			( o ? '<p class="small"><a class="a-text-btn" href="#letters/' + encodeURIComponent( o ) + '/write">' + icon( 'mail', 16 ) + esc( _f( __( 'Write to %s', 'stubli' ), name ) ) + '</a></p>' : '' ) + '</form>';
	}
	// Your own entries in a friend's guest book (0.71.0): Edit and Delete, like your comments on their posts.
	function frGbE() { return ( fr.gbe = fr.gbe && fr.gbe.fid === fr.id ? fr.gbe : { fid: fr.id, edit: 0, text: '', busy: false, err: '', ask: 0, msg: '' } ); }
	function frGbWords( e ) {
		var g = frGbE(), k = +e.reply || 0;
		if ( ! k || g.edit !== k ) { return '<p>' + esc( e.text ) + '</p>'; }
		return '<label class="sr" for="a-fr-gbe">' + __( 'Your message', 'stubli' ) + '</label><textarea id="a-fr-gbe" class="a-textarea" rows="4" maxlength="1000">' + esc( g.text ) + '</textarea>' +
			( g.err ? '<p class="a-help" role="alert">' + esc( g.err ) + '</p>' : '' );
	}
	function frGbActs( e ) {
		var g = frGbE(), k = +e.reply || 0;
		if ( ! k ) { return ''; }
		if ( g.edit === k ) { return '<div class="a-row a-fr-gbacts"><button type="button" class="a-btn" data-fr-gbe-save="' + k + '"' + ( g.busy ? ' disabled' : '' ) + '>' + ( g.busy ? __( 'Saving…', 'stubli' ) : __( 'Save', 'stubli' ) ) + '</button><button type="button" class="a-text-btn" data-fr-gbe="' + k + '">' + __( 'Cancel', 'stubli' ) + '</button></div>'; }
		if ( g.ask === k ) { return '<div class="a-cm-sure a-fr-gbacts"><p><strong>' + __( 'Delete your entry?', 'stubli' ) + '</strong></p><div class="a-row"><button type="button" class="a-btn a-danger" data-fr-gbd-yes="' + k + '"' + ( g.busy ? ' disabled' : '' ) + '>' + ( g.busy ? __( 'Deleting…', 'stubli' ) : __( 'Delete entry', 'stubli' ) ) + '</button><button type="button" class="a-text-btn" data-fr-gbd="' + k + '">' + __( 'Keep it', 'stubli' ) + '</button></div></div>'; }
		return '<p class="a-cm-acts a-fr-gbacts"><button type="button" class="a-text-btn" data-fr-gbe="' + k + '">' + __( 'Edit', 'stubli' ) + '</button><button type="button" class="a-text-btn a-danger-text" data-fr-gbd="' + k + '">' + __( 'Delete', 'stubli' ) + '</button></p>';
	}
	function bindGbMine( fid, name ) {
		var g = frGbE(), t = fr.tabs.guestbook, c = t && t.d;
		if ( ! c ) { return; }
		var all = function () { return ( c.entries || [] ).concat( c.mine || [] ); };
		var row = function ( k ) { return all().filter( function ( x ) { return +x.reply === k; } )[ 0 ] || null; };
		var focus = function ( sel ) { var el = $( sel ); if ( el ) { el.focus( { preventScroll: true } ); } };
		$$( '[data-fr-gbe]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var k = +b.dataset.frGbe, r = row( k ); g.edit = g.edit === k ? 0 : k; g.ask = 0; g.err = ''; g.msg = ''; g.text = r ? r.text : '';
			frRedraw( fid ); focus( g.edit ? '#a-fr-gbe' : '[data-fr-gbe="' + k + '"]' );
		} ); } );
		var ta = $( '#a-fr-gbe' ); if ( ta ) { ta.addEventListener( 'input', function () { g.text = ta.value; } ); }
		$$( '[data-fr-gbe-save]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var k = +b.dataset.frGbeSave, v = ( g.text || '' ).trim();
			if ( ! v ) { g.err = __( 'Write a few words first, or delete the entry instead.', 'stubli' ); frRedraw( fid ); focus( '#a-fr-gbe' ); return; }
			g.busy = true; frRedraw( fid );
			send( 'POST', 'replies/' + k, { text: v } ).then( function ( r ) {
				g.busy = false; g.edit = 0; all().forEach( function ( x ) { if ( +x.reply === k ) { x.text = r.text; x.edited = r.edited; } } );
				g.msg = r.status === 'sent' ? _f( __( 'Saved. %s\'s Stubli has the new words too.', 'stubli' ), name ) : r.status === 'paused' ? _f( __( 'Saved. %s is taking a break, so the new words reach %s\'s Stubli once %s is back.', 'stubli' ), name, name, name ) : _f( __( 'Saved on your site. %s\'s Stubli didn\'t answer just now, so Stubli will keep trying for a week.', 'stubli' ), name );
				frRedraw( fid ); focus( '[data-fr-gbe="' + k + '"]' );
			}, function ( e ) { g.busy = false; g.err = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); frRedraw( fid ); focus( '#a-fr-gbe' ); } );
		} ); } );
		$$( '[data-fr-gbd]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var k = +b.dataset.frGbd; g.ask = g.ask === k ? 0 : k; g.edit = 0; g.msg = ''; frRedraw( fid ); focus( g.ask ? '[data-fr-gbd-yes="' + k + '"]' : '[data-fr-gbd="' + k + '"]' );
		} ); } );
		$$( '[data-fr-gbd-yes]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var k = +b.dataset.frGbdYes; g.busy = true; frRedraw( fid );
			send( 'DELETE', 'replies/' + k, null ).then( function () {
				g.busy = false; g.ask = 0; g.msg = __( 'Deleted.', 'stubli' );
				c.entries = ( c.entries || [] ).filter( function ( x ) { return +x.reply !== k; } ); c.mine = ( c.mine || [] ).filter( function ( x ) { return +x.reply !== k; } );
				frRedraw( fid );
			}, function ( e ) { g.busy = false; g.ask = 0; g.msg = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); frRedraw( fid ); } );
		} ); } );
	}
	function bindGbSign( fid, gb ) {
		var g = fr.gb; if ( ! g || g.fid !== fid ) { return; }
		var focus = function ( sel ) { var el = $( sel ); if ( el ) { el.focus( { preventScroll: true } ); } };
		var op = $( '[data-fr-gb-open]' ); if ( op ) { op.addEventListener( 'click', function () { g.open = true; g.err = ''; frRedraw( fid ); focus( '#a-fr-gbt' ); } ); }
		var cn = $( '[data-fr-gb-cancel]' ); if ( cn ) { cn.addEventListener( 'click', function () { g.open = false; g.err = ''; frRedraw( fid ); focus( '[data-fr-gb-open]' ); } ); }
		var ta = $( '#a-fr-gbt' ); if ( ta ) { ta.addEventListener( 'input', function () { g.text = ta.value; } ); }
		var f = $( '[data-fr-gb-form]' ); if ( ! f ) { return; }
		f.addEventListener( 'submit', function ( ev ) {
			ev.preventDefault(); if ( g.busy ) { return; }
			g.text = ta.value;
			if ( ! g.text.trim() ) { g.err = __( 'Write something first.', 'stubli' ); frRedraw( fid ); focus( '#a-fr-gbt' ); return; }
			g.busy = true; g.err = ''; frRedraw( fid );
			send( 'POST', 'comments', { url: gb, text: g.text.trim() } ).then( function () {
				g.busy = false; g.done = true; g.open = false; g.text = '';
				// Your entry comes back with Edit and Delete, shown or waiting for their OK (0.71.0).
				if ( fr.id === fid ) { delete fr.tabs.guestbook; }
				frRedraw( fid ); focus( '[data-fr-gb-done]' );
			}, function ( e ) {
				g.busy = false; g.err = e && e.code === 'offline' ? __( 'No connection right now. Try again when you\'re back online.', 'stubli' ) : ( ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ) ); frRedraw( fid ); focus( '#a-fr-gbt' );
			} );
		} );
	}
	// What the chosen tab shows.
	function frPanel( fid, key, tabs, d, name ) {
		var tab = tabs.filter( function ( x ) { return x.key === key; } )[ 0 ] || {}, L = fr.live || {}, pg = L.page || {}, prof = L.profile || {}, first = libFirst( name );
		if ( tab.cached ) {
			var list = ( d && d.items ) || [], waiting = ! fr.d && ! fr.err;
			return ( list.length ? '<ul class="a-fr-grid has-cap">' + list.map( function ( it ) { return frTile( it, fid ); } ).join( '' ) + '</ul>' : waiting ? frSkel() : fr.err ? '' : '<p class="muted a-fr-none">' + __( 'No photos yet.', 'stubli' ) + '</p>' ) +
				( fr.live ? frAway( key, null, d, name ) : '' );
		}
		var t = fr.tabs[ key ];
		if ( ! t || ( ! t.d && ! t.why ) ) { if ( ! t || ! t.busy ) { frTabLoad( fid, key ); } return frSkel( key ); }
		if ( t.why ) { return frAway( key, t, d, name ); }
		var c = t.d, more = '';
		if ( c.more ) { more = '<button type="button" class="a-btn quiet wide a-fr-moreb" data-fr-more' + ( t.busy ? ' disabled' : '' ) + '>' + ( t.busy ? __( 'Loading…', 'stubli' ) : __( 'Show more', 'stubli' ) ) + '</button>'; }
		if ( key === 'all' || /^c\d+$/.test( key ) ) {
			var coll = tab.coll, items = c.items || [];
			return ( coll && tab.label !== coll.name ? '<h2 class="a-fr-wall">' + esc( coll.name ) + '</h2>' : '' ) +
				( c.description ? '<p class="a-you-line">' + esc( c.description ) + '</p>' : '' ) +
				( items.length ? '<ul class="a-fr-grid has-cap' + ( c.shape && c.shape !== 'portrait' ? ' is-' + esc( c.shape ) : '' ) + '">' + items.map( function ( p ) { return lvTile( p, fid ); } ).join( '' ) + '</ul>' : '<p class="muted a-fr-none">' + __( 'No photos yet.', 'stubli' ) + '</p>' ) + more;
		}
		if ( key === 'journal' ) {
			var pins = pg.pins || [], topics = pg.topics || [], es = ( c.entries || [] ).slice();
			es.sort( function ( a, b ) { var x = pins.indexOf( a.id ), y = pins.indexOf( b.id ); return ( x < 0 ? 99 : x ) - ( y < 0 ? 99 : y ); } );
			if ( fr.topic && ! topics.some( function ( x ) { return x.id === fr.topic; } ) ) { fr.topic = 0; }
			var shown = es.filter( function ( e ) { return ! fr.topic || e.topic === fr.topic; } );
			// All entries (0.69.0): every public entry by month, newest first, as their page's month view. Asked a page
			// at a time until there are no more.
			if ( fr.jall ) {
				if ( c.more && ! t.busy ) { frTabLoad( fid, key, true ); }
				var months = [], lang = document.documentElement.lang || undefined;
				( c.entries || [] ).forEach( function ( e ) {
					var dt = new Date( e.date ), m = isNaN( dt ) ? '' : dt.toLocaleDateString( lang, { month: 'long', year: 'numeric' } ), last = months[ months.length - 1 ];
					if ( ! last || last.m !== m ) { last = { m: m, list: [] }; months.push( last ); }
					last.list.push( e );
				} );
				return '<div class="a-fr-jall"><button type="button" class="a-text-btn a-fr-jback" data-fr-jall="0">' + icon( 'back', 16 ) + __( 'Journal', 'stubli' ) + '</button><h2 class="a-fr-wall">' + __( 'All entries', 'stubli' ) + '</h2>' +
					months.map( function ( g ) {
						return '<section class="a-fr-month">' + ( g.m ? '<h3 class="a-label">' + esc( g.m ) + '</h3>' : '' ) + '<ul>' + g.list.map( function ( e ) {
							var dt = new Date( e.date ), day = isNaN( dt ) ? '' : dt.toLocaleDateString( lang, { weekday: 'short', day: 'numeric' } );
							return '<li><a href="#friend/' + fid + '/j' + e.id + '"><time datetime="' + esc( e.date ) + '">' + esc( day ) + '</time><span' + ( e.title ? '' : ' class="is-words"' ) + '>' + esc( e.title || chars( e.excerpt || '', 60 ) ) + '</span></a></li>';
						} ).join( '' ) + '</ul></section>';
					} ).join( '' ) +
					( c.more ? '<p class="muted small" role="status">' + __( 'Loading…', 'stubli' ) + '</p>' : '' ) + '</div>';
			}
			// Each entry as the tile their Journal tab draws (0.69.0): its photo, or a paper tile with its title and first lines.
			var jtile = function ( e ) {
				var src = typeof e.tile === 'string' ? e.tile : frEntryImg( e.html );
				return lvTile( { kind: 'entry', id: e.id, date: e.date, images: src ? [ { tile: src } ] : [], pinned: pins.indexOf( e.id ) > -1, entry: { title: e.title, excerpt: e.excerpt } }, fid, true );
			};
			return ( es.length ? '<p class="a-fr-jnav"><button type="button" class="a-text-btn" data-fr-jall="1">' + __( 'All entries', 'stubli' ) + '</button></p>' : '' ) +
				( topics.length ? '<div class="a-lib-kinds a-fr-topics" role="group" aria-label="' + esc( __( 'Topics', 'stubli' ) ) + '"><button type="button" class="a-chip" data-fr-topic="0" aria-pressed="' + ( ! fr.topic ) + '">' + __( 'All', 'stubli' ) + '</button>' + topics.map( function ( x ) { return '<button type="button" class="a-chip" data-fr-topic="' + x.id + '" aria-pressed="' + ( fr.topic === x.id ) + '">' + esc( x.name ) + '</button>'; } ).join( '' ) + '</div>' : '' ) +
				( shown.length ? '<ul class="a-fr-grid has-cap a-fr-jgrid">' + shown.map( jtile ).join( '' ) + '</ul>' : '<p class="muted a-fr-none">' + esc( _f( __( '%s\'s journal is still a blank page. Good stories take their time.', 'stubli' ), first ) ) + '</p>' ) + more;
		}
		if ( key === 'guestbook' ) {
			var gb = tab.url || frTabUrl( 'guestbook', d && d.site_url ), en = c.entries || [];
			return ( pg.gb_intro ? '<p class="a-you-line">' + esc( pg.gb_intro ) + '</p>' : '' ) +
				( prof.on_break ? '<p class="a-help">' + __( 'The guest book is paused for now.', 'stubli' ) + '</p>' : '' ) +
				( en.length ? '<div class="a-fr-gbs">' + en.map( function ( e ) {
					var a = e.author || {}, who = a.fid ? '<a href="#friend/' + a.fid + '"><strong>' + esc( a.name ) + '</strong></a>' : ( a.url ? '<a href="' + esc( a.url ) + '" target="_blank" rel="noopener"><strong>' + esc( a.name ) + '</strong></a>' : '<strong>' + esc( a.name ) + '</strong>' );
					var sub = a.guest ? ( a.from ? _f( __( 'from %s, signed without a Stubli', 'stubli' ), a.from ) : __( 'signed without a Stubli', 'stubli' ) ) : hostOf( a.url );
					return '<article class="a-fr-gb' + ( e.pinned ? ' is-pinned' : '' ) + '">' + ( e.pinned ? '<span class="a-fr-gb-pin">' + icon( 'pin', 13 ) + __( 'Pinned', 'stubli' ) + '</span>' : '' ) + frGbWords( e ) +
						'<footer>' + ( a.guest ? '<span class="a-av a-ini" style="width:28px;height:28px" aria-hidden="true">' + esc( initials( a.name ) ) + '</span>' : face( a.avatar, a.name, 28 ) ) + '<span>' + who + '<span class="muted small">' + esc( sub ) + ( e.date ? ' · ' + esc( gentle( e.date ) ) : '' ) + ( e.edited ? ' · ' + __( 'Edited', 'stubli' ) : '' ) + '</span></span></footer>' + frGbActs( e ) + '</article>';
				} ).join( '' ) + '</div>' : ( c.mine && c.mine.length ? '' : '<p class="a-fr-none"><strong>' + __( 'No signatures yet', 'stubli' ) + '</strong><br><span class="muted">' + __( 'Be the first to say hello.', 'stubli' ) + '</span></p>' ) ) +
				// Yours that don't show there yet: only you see them here, and you can still change or delete them.
				( c.mine && c.mine.length ? '<div class="a-fr-gbs">' + c.mine.map( function ( m ) {
					return '<article class="a-fr-gb is-mine">' + frGbWords( m ) + '<footer>' + face( ( me.p && me.p.avatar ) || '', B.name || '', 28 ) + '<span><strong>' + esc( unent( B.name || '' ) ) + '</strong><span class="muted small">' + esc( gentle( m.date ) ) + ( m.edited ? ' · ' + __( 'Edited', 'stubli' ) : '' ) + ' · ' + esc( _f( __( 'Waiting for %s\'s OK', 'stubli' ), first ) ) + '</span></span></footer>' + frGbActs( m ) + '</article>';
				} ).join( '' ) + '</div>' : '' ) +
				( fr.gbe && fr.gbe.msg ? '<p class="a-help" role="status">' + esc( fr.gbe.msg ) + '</p>' : '' ) +
				( prof.on_break || ! /^https?:\/\//.test( gb ) ? '' : frGbSign( fid, gb, name, d ) );
		}
		if ( key === 'favourites' ) {
			var secs = c.sections || [], sites = c.sites || [];
			var row = function ( i ) {
				var sub = i.note || hostOf( i.url ), body = '<span><strong>' + esc( i.label ) + '</strong>' + ( sub ? '<span class="muted">' + esc( sub ) + '</span>' : '' ) + '</span>';
				return i.url ? '<li><a class="a-fav-row" href="' + esc( i.url ) + '" target="_blank" rel="noopener"' + ( i.map ? ' aria-label="' + esc( _f( __( '%s, on a map', 'stubli' ), i.label ) + ( i.note ? '. ' + i.note : '' ) ) + '"' : '' ) + '>' + body + icon( i.map ? 'place' : 'chev', 18 ) + '</a></li>' : '<li><div class="a-fav-row is-plain">' + body + '</div></li>';
			};
			return secs.map( function ( s ) { return '<section class="a-fr-fav"' + ( s.group ? ' aria-label="' + esc( s.group ) + '"' : '' ) + '>' + ( s.group ? '<h3 class="a-label">' + esc( s.group ) + '</h3>' : '' ) + '<ul class="a-fav a-fr-links">' + s.items.map( row ).join( '' ) + '</ul></section>'; } ).join( '' ) +
				( c.partial ? '<div class="a-fr-away-wrap">' + frOut( frTabUrl( 'favourites', d && d.site_url ), name ) + '</div>' : '' ) +
				( sites.length ? '<section class="a-fr-fav"><h3 class="a-label">' + __( 'Sites I follow', 'stubli' ) + '</h3><p class="muted small">' + __( 'People I like to visit', 'stubli' ) + '</p><ul class="a-fav a-fr-links">' + sites.map( function ( s ) {
					var nm = unent( s.name || '' ).trim() || hostOf( s.url );
					return '<li><a class="a-fav-row a-fr-site" href="' + esc( s.fid ? '#friend/' + s.fid : s.url ) + '"' + ( s.fid ? '' : ' target="_blank" rel="noopener"' ) + '>' + face( s.avatar, nm, 36 ) + '<span><strong>' + esc( nm ) + '</strong>' + ( s.note ? '<span class="muted">' + esc( s.note ) + '</span>' : '' ) + '</span>' + icon( 'chev', 18 ) + '</a></li>';
				} ).join( '' ) + '</ul></section>' : '' ) +
				( ! secs.length && ! sites.length && ! c.partial ? '<p class="muted a-fr-none">' + __( 'No favourites here yet.', 'stubli' ) + '</p>' : '' );
		}
		if ( key === 'library' ) {
			if ( ! c.on ) { return '<p class="muted a-fr-none">' + esc( _f( __( '%s hasn\'t added a Library yet.', 'stubli' ), first ) ) + '</p>'; }
			// As their Library tab draws it (0.69.0): what they lend (and help with), Borrowed, Now reading, To borrow with
			// its kinds as filters once there's more than one.
			var things = ( c.items || [] ).filter( function ( b ) { return ! b.just; } ), reading = things.filter( function ( b ) { return !! b.reading; } ), shelf = things.filter( function ( b ) { return ! b.reading; } ), borrowed = c.borrowed || [];
			var kinds = libKinds().filter( function ( k ) { return shelf.some( function ( b ) { return ( b.kind || 'book' ) === k[ 0 ]; } ); } );
			if ( fr.lkind && ! kinds.some( function ( k ) { return k[ 0 ] === fr.lkind; } ) ) { fr.lkind = ''; }
			var ltile = function ( b, lendable ) {
				var badge = lendable && b.onLoan ? [ __( 'On loan', 'stubli' ), 'is-light' ] : ( b.friends ? [ __( 'For friends', 'stubli' ), 'is-friends' ] : null );
				return '<li><a class="a-lib-pick" href="#library/of/' + fid + '" data-fr-lib="' + b.id + '">' + libCover( b ) + ( badge ? '<span class="a-lib-badge ' + badge[ 1 ] + '">' + esc( badge[ 0 ] ) + '</span>' : '' ) + '<span class="a-lib-t">' + esc( b.title ) + '</span>' + ( b.author ? '<span class="muted">' + esc( b.author ) + '</span>' : ( b.kind && b.kind !== 'book' ? '<span class="muted">' + esc( libKind( b.kind )[ 4 ] ) + '</span>' : '' ) ) + '</a></li>';
			};
			var skills = shelf.some( function ( b ) { return b.kind === 'skill'; } );
			return '<p class="muted a-fr-libline">' + esc( skills ? _f( __( 'Things %1$s is happy to lend, and what %2$s can help with.', 'stubli' ), first, first ) : _f( __( 'Things %s is happy to lend.', 'stubli' ), first ) ) + '</p>' +
				( c.area || c.handover ? '<p class="a-lib-where">' + icon( 'place', 16 ) + esc( [ c.area, c.handover ].filter( Boolean ).join( ' · ' ) ) + '</p>' : '' ) +
				( borrowed.length ? '<h3 class="a-label">' + __( 'Borrowed', 'stubli' ) + '</h3><ul class="a-lib-grid">' + borrowed.map( function ( b ) { return '<li><div class="a-lib-pick">' + libCover( { kind: b.kind, title: b.title } ) + '<span class="a-lib-t">' + esc( b.title ) + '</span><span class="muted">' + __( 'borrowed from a neighbour', 'stubli' ) + '</span></div></li>'; } ).join( '' ) + '</ul>' : '' ) +
				( reading.length ? '<h3 class="a-label">' + __( 'Now reading', 'stubli' ) + '</h3><ul class="a-lib-grid">' + reading.map( function ( b ) { return ltile( b, false ); } ).join( '' ) + '</ul>' : '' ) +
				( shelf.length ? ( reading.length || borrowed.length ? '<h3 class="a-label">' + __( 'To borrow', 'stubli' ) + '</h3>' : '' ) +
					( kinds.length > 1 ? '<div class="a-lib-kinds a-fr-topics" role="group" aria-label="' + esc( __( 'Show', 'stubli' ) ) + '"><button type="button" class="a-chip" data-fr-lkind="" aria-pressed="' + ( ! fr.lkind ) + '">' + __( 'All', 'stubli' ) + '</button>' + kinds.map( function ( k ) { return '<button type="button" class="a-chip" data-fr-lkind="' + k[ 0 ] + '" aria-pressed="' + ( fr.lkind === k[ 0 ] ) + '"><span aria-hidden="true">' + k[ 5 ] + '</span> ' + esc( k[ 3 ] ) + '</button>'; } ).join( '' ) + '</div>' : '' ) +
					'<ul class="a-lib-grid">' + shelf.filter( function ( b ) { return ! fr.lkind || ( b.kind || 'book' ) === fr.lkind; } ).map( function ( b ) { return ltile( b, true ); } ).join( '' ) + '</ul>' :
					( reading.length || borrowed.length ? '' : '<p class="muted">' + esc( _f( __( 'Nothing on %s\'s shelf yet.', 'stubli' ), first ) ) + '</p>' ) );
		}
		return '';
	}
	// One of their posts or entries, in the shape Home's posts have, so it opens and takes a comment as in Home. A post
	// Home also has keeps Home's id; any other is commented on by its address (POST comments, as from their website).
	function frWho( d ) { return { name: ( d && d.name ) || '', url: ( d && d.site_url ) || '', avatar: ( d && d.avatar ) || '' }; }
	// Links in their words open outside the app (the server already marks them; this keeps it so for older answers).
	function frLinksOut( html ) {
		if ( ! html || html.indexOf( '<a' ) < 0 ) { return html || ''; }
		var t = document.createElement( 'template' ); t.innerHTML = html;
		t.content.querySelectorAll( 'a[href]' ).forEach( function ( a ) { a.setAttribute( 'target', '_blank' ); a.setAttribute( 'rel', 'noopener nofollow' ); } );
		return t.innerHTML;
	}
	// An entry's first photo shows its grid tile, already on the phone, until the large one has come whole (0.86.1): on a
	// weak connection it showed a strip of itself over an empty box. Only when both are the same photo and shape.
	function frUnder( html, tile ) {
		if ( ! tile || ! html ) { return html || ''; }
		var t = document.createElement( 'template' ); t.innerHTML = html;
		var im = t.content.querySelector( 'img' ), base = function ( u ) { return String( u || '' ).replace( /[?#].*$/, '' ).replace( /(-\d+x\d+)?\.\w+$/, '' ); };
		if ( ! im || base( im.getAttribute( 'src' ) ) !== base( tile ) ) { return html; }
		im.style.background = 'url("' + tile.replace( /["\\\n]/g, encodeURIComponent ) + '") center / cover no-repeat';
		im.setAttribute( 'data-under', tile );
		return t.innerHTML;
	}
	function frPostShape( p, fid, d ) {
		var id = p.kind === 'entry' ? 'j' + p.id : ( p.item ? p.item : 'p' + p.id );
		if ( fr.shapes[ id ] ) { return fr.shapes[ id ]; }
		var e = p.kind === 'entry' ? ( p.entry || p ) : null;
		return ( fr.shapes[ id ] = e ? { id: id, follow: fid, author: frWho( d ), published: e.date || p.date, permalink: e.url || p.link || '', images: [], caption_html: ( e.title ? '<h2 class="a-fr-entry-h">' + esc( e.title ) + '</h2>' : '' ) + '<div class="a-fr-entry-text">' + frUnder( frLinksOut( e.html ), ( ( p.images || [] )[ 0 ] || {} ).tile ) + '</div>', content_note: '', audience: '', my_comments: 0, curl: e.url || p.link || '', rpost: e.id || p.id, entry: true } :
			{ id: id, follow: fid, author: frWho( d ), published: p.date, permalink: p.link, image: ( p.images[ 0 ] || {} ).url || '', images: p.images.map( function ( im ) { return { url: im.url, alt: im.alt, video: im.video, type: im.type, tile: im.tile }; } ), caption_html: frLinksOut( p.caption ), content_note: p.note || '', audience: p.friends ? 'friends' : '', my_comments: p.mine || 0, curl: p.item ? '' : p.link, rpost: p.id } );
	}
	// A post or entry of theirs already asked for, by the address's last part (a Home id, p<post>, j<entry>).
	function frFind( iid, fid, d ) {
		var found = null;
		Object.keys( fr.tabs ).forEach( function ( k ) {
			var t = fr.tabs[ k ], c = t && t.d;
			if ( found || ! c ) { return; }
			( c.items || [] ).forEach( function ( p ) { if ( ! found && ( ( p.kind === 'entry' ? 'j' + p.id : ( p.item ? String( p.item ) : 'p' + p.id ) ) === iid || ( iid.charAt( 0 ) === 'p' && p.kind !== 'entry' && 'p' + p.id === iid ) ) ) { found = frPostShape( p, fid, d ); } } );
			( c.entries || [] ).forEach( function ( e ) { if ( ! found && e.html !== undefined && 'j' + e.id === iid ) { found = frPostShape( { kind: 'entry', id: e.id, entry: e }, fid, d ); } } );
		} );
		// A post from their Latest card (0.69.0).
		var lt = fr.live && fr.live.page && fr.live.page.latest;
		if ( ! found && lt ) { ( lt.items || [] ).concat( lt.week || [] ).forEach( function ( p ) { if ( ! found && ( p.kind === 'entry' ? 'j' + p.id : ( p.item ? String( p.item ) : 'p' + p.id ) ) === iid ) { found = frPostShape( p, fid, d ); } } ); }
		return found;
	}
	// The first photo in a journal entry's text: its tile on a Stubli older than 0.69.0, which doesn't say.
	function frEntryImg( html ) {
		var m = /<img\b[^>]*\bsrc="([^"]+)"/i.exec( html || '' );
		return m ? m[ 1 ].replace( /&amp;/g, '&' ) : '';
	}
	// "Followed by Anna and Ben" (0.68.0, audit item 10): only people you follow, at most two, never a number.
	function frBy( d ) {
		var by = ( ( d && d.followed_by ) || [] ).slice( 0, 2 ).map( function ( x ) { return unent( x.name ); } ).filter( Boolean );
		if ( ! by.length ) { return ''; }
		return '<p class="muted small a-fr-by">' + esc( _f( __( 'Followed by %s', 'stubli' ), by.length > 1 ? _f( __( '%s and %s', 'stubli' ), by[ 0 ], by[ 1 ] ) : by[ 0 ] ) ) + '</p>';
	}
	// The posts of the grid you tapped in, from the tapped one on (0.68.0): null when it wasn't tapped in their grid (Home's
	// Open, What's new) or in their Journal, which opens one entry at a time. Photos scroll with photos, as in your own
	// Posts (0.87.0, Celestine: "the journal is also mixed in"); an entry opens alone, wherever it was tapped.
	function frRun( fid, iid, d, one ) {
		if ( fr.photoBack !== '#friend/' + fid || ( one && one.entry ) ) { return null; }
		var tabs = fr.live ? frTabList() : null, key = tabs ? frTabNow( tabs ) : '', tab = tabs ? tabs.filter( function ( x ) { return x.key === key; } )[ 0 ] || {} : { cached: true };
		var list;
		if ( tab.cached ) { list = ( ( d && d.items ) || [] ).filter( function ( x ) { return frHas( x, fid ); } ); }
		else if ( key === 'all' || /^c\d+$/.test( key ) ) { var t = fr.tabs[ key ]; list = ( ( t && t.d && t.d.items ) || [] ).map( function ( p ) { return frPostShape( p, fid, d ); } ); }
		else { return null; }
		var at = -1;
		list.forEach( function ( x, k ) { if ( at < 0 && ( x === one || String( x.id ) === iid ) ) { at = k; } } );
		if ( at < 0 ) { return null; }
		list = list.slice( at ).filter( function ( x ) { return ! x.entry; } ); list[ 0 ] = one;
		return list;
	}
	function viewFriend( fid, iid ) {
		iid = String( iid || '' ); if ( iid === '0' ) { iid = ''; }
		if ( fr.id !== fid ) { fr.id = fid; fr.d = null; fr.err = ''; fr.fresh = true; fr.openAt = Date.now(); fr.shown = !! frMem[ fid ]; fr.held = false; clearTimeout( fr.holdT ); fr.tab = ''; fr.menu = false; fr.ci = 0; fr.topic = 0; fr.week = false; fr.jall = false; fr.gb = null; fr.lkind = ''; }
		var mm = fr.fresh ? frMem[ fid ] : null, stale = false;
		if ( mm ) { fr.d = mm.d; fr.live = mm.live; fr.liveT = mm.t; fr.tabs = mm.tabs; fr.shapes = mm.shapes; stale = Date.now() - mm.t > 120000; }
		else if ( fr.fresh ) { fr.live = null; fr.tabs = {}; fr.shapes = {}; }
		if ( fr.fresh || ( ! fr.d && ! fr.err ) ) { fr.fresh = false; frLoad( fid ); }
		// From memory and older than two minutes: their profile and the tab you're on are asked again, behind what shows.
		if ( stale ) { frLive( fid ); var sk = fr.tab || frFirstKey( fr.live ); if ( sk && fr.tabs[ sk ] && fr.tabs[ sk ].d ) { frTabLoad( fid, sk ); } }
		var d = fr.d || frSeed( fid ), L = fr.live || {}, prof = L.profile || null;
		var name = unent( ( prof && prof.name ) || ( d && d.name ) || '' ).trim() || ( d && ( d.address || hostOf( d.site_url ) ) ) || '';
		var back = tmPrev() || ( iid ? ( fr.photoBack || '#friend/' + fid ) : ( fr.from || '#home' ) );
		// ⋯ at the right, like Instagram: their own website (↗, a new tab) and Unfollow.
		var more = d ? '<button type="button" class="a-text-btn a-fr-more" data-fr-menu aria-haspopup="true" aria-expanded="' + ( fr.menu ? 'true' : 'false' ) + '" aria-label="' + esc( __( 'Options', 'stubli' ) ) + '">' + icon( 'dots', 22 ) + '</button>' : '<span></span>';
		var menu = d && fr.menu ? '<div class="a-fr-menu">' + ( /^https?:\/\//.test( d.site_url || '' ) ? '<a class="a-fr-menu-i a-fr-out" href="' + esc( d.site_url ) + '" target="_blank" rel="noopener">' + esc( _f( __( 'See %s\'s page', 'stubli' ), name ) ) + ' <span aria-hidden="true">↗</span></a>' : '' ) +
			// The pages in their page's top bar (0.69.0), on their site.
			( ( L.page && L.page.pages ) || [] ).map( function ( x ) { return '<a class="a-fr-menu-i a-fr-out" href="' + esc( x.url ) + '" target="_blank" rel="noopener">' + esc( x.title ) + ' <span aria-hidden="true">↗</span></a>'; } ).join( '' ) +
			'<button type="button" class="a-fr-menu-i a-menu-danger" data-fr-menu-unfollow>' + esc( _f( __( 'Unfollow %s', 'stubli' ), name ) ) + '</button></div>' : '';
		var head = '<header class="a-head a-fr-top"><a class="a-text-btn" href="' + esc( back ) + '" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + '</a><h1>' + esc( name ) + '</h1>' + more + menu + '</header>';
		var notice = fr.err ? '<div class="a-notice" role="alert"><p>' + esc( fr.err ) + '</p><button type="button" class="a-btn quiet" data-fr-retry>' + __( 'Try again', 'stubli' ) + '</button></div>' : '';
		var list = ( d && d.items ) || [];
		if ( iid ) {
			// One photo (or journal entry), larger, as in Home: Comment works the same; Back returns to the tab where you were.
			// Once the page has loaded, only what its answer holds (a friends-only post that stopped is gone here too).
			var one = /^\d+$/.test( iid ) ? ( fr.d ? list : list.concat( feed.items, wn.items || [] ) ).filter( function ( x ) { return frHas( x, fid ) && +x.id === +iid; } )[ 0 ] : null;
			one = one || frFind( iid, fid, d );
			var asking = Object.keys( fr.tabs ).some( function ( k ) { return fr.tabs[ k ] && fr.tabs[ k ].busy; } );
			if ( ! one && ( fr.d || fr.err ) && ! asking ) { if ( ! tmGone() ) { goReplace( '#friend/' + fid ); } return; }
			// Tapped in their grid (0.68.0, audit item 2): a list titled "Posts" with their name under it, the post you
			// tapped first and their next posts in the grid's order as you scroll, ending with "That's everything for now".
			var run = one && frRun( fid, iid, d, one ), posts = run || ( one ? [ one ] : [] );
			var title = run ? __( 'Posts', 'stubli' ) : iid.charAt( 0 ) === 'j' ? __( 'Journal', 'stubli' ) : '';
			root.innerHTML = '<header class="a-head a-fr-top"><a class="a-text-btn" href="' + esc( back ) + '" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + '</a>' + postsTitle( title, name ) + '<span></span></header>' +
				'<main class="a-main a-fr a-fr-one" id="main">' + notice + ( one ? posts.map( function ( x ) { return item( x, { page: true, fold: x.entry ? 0 : 3 } ); } ).join( '' ) + ( run ? postsEnd() : '' ) : '<div class="a-fr-skel" aria-hidden="true"></div><p class="sr" role="status">' + __( 'Loading…', 'stubli' ) + '</p>' ) + '</main>';
			if ( one ) { bindItems( function () { viewFriend( fid, iid ); }, function () { return posts; } ); }
			frKeep( fid );
		} else {
			// Drawn once, whole (0.78.0, iPhone check: their page filled in four steps, the cover arriving last and
			// pushing everything down). Opened for the first time this visit, the screen waits up to FR_HOLD for their
			// profile and first tab with only its top line showing, then draws everything at once. Slower than that,
			// the grey shapes hold the places as before. From memory, it shows at once.
			if ( frHolding( fid ) ) {
				root.innerHTML = head + '<main class="a-main a-fr is-holding" id="main"><p class="sr" role="status">' + __( 'Loading…', 'stubli' ) + '</p></main>';
				fr.held = true; clearTimeout( fr.holdT ); fr.holdT = setTimeout( function () { frRedraw( fid ); }, Math.max( 30, FR_HOLD - ( Date.now() - fr.openAt ) + 10 ) );
				bindFrActs( fid, name, back );
				return;
			}
			var arrive = fr.held && ! fr.shown; fr.shown = true;
			var tabs = fr.live ? frTabList() : null, key = tabs ? frTabNow( tabs ) : '';
			// Their profile on its way: the tabs' row and a grey grid hold its place, so nothing below moves when it comes.
			var liveWait = ! fr.live && fr.liveBusy === fid && ! fr.err;
			var bio = ( prof && prof.bio ) || ( d && d.bio ) || '', o = originOf( d && d.site_url );
			var deck = ( prof && prof.prompts || [] ).map( function ( c ) { return { q: c.q, a: c.a }; } ).concat( skillsCard( prof ) );
			var cardLink = function ( key, words ) { return prof.on_break || ! o ? '' : '<a class="a-pcard-reply" href="#letters/' + encodeURIComponent( o ) + '/write/' + key + '"><span>' + words + '</span></a>'; };
			// One row of folder tabs, as on their page (0.86.0): collections, Journal, then Guest book, Favourites and Library,
			// each still opening here in the app.
			var row = tabs ? '<div class="a-you-tabs"><div class="a-ctabs-row a-fr-tabs" data-a-tabs role="group" aria-label="' + esc( _f( __( '%s\'s page', 'stubli' ), libFirst( name ) ) ) + '">' + tabs.map( function ( t ) {
				if ( t.gap ) { return '<span class="a-ctabs-gap"></span>'; }
				if ( t.icon ) { return placeTab( 'button', 'type="button" data-fr-tab="' + t.key + '" aria-pressed="' + ( t.key === key ) + '"', t.icon, t.label ); }
				return '<button type="button" class="a-ctab" data-fr-tab="' + esc( t.key ) + '" aria-pressed="' + ( t.key === key ) + '"' + ( t.name && t.name !== t.label ? ' aria-label="' + esc( t.name ) + '" title="' + esc( t.name ) + '"' : '' ) + '><span class="a-ctab-l">' + esc( t.label ) + '</span></button>';
			} ).join( '' ) + '</div></div>' : liveWait ? '<div class="a-you-tabs a-fr-tabs-wait" aria-hidden="true"><div class="a-ctabs-row"><span class="a-ctab"></span><span class="a-ctab"></span><span class="a-ctab"></span></div></div>' : '';
			var panel = liveWait ? '<div class="a-you-grid a-fr-panel">' + frSkel() + '</div>' : tabs ? '<div class="a-you-grid a-fr-panel" data-fr-panel>' + frPanel( fid, key, tabs, d, name ) + '</div>' :
				( list.length ? '<ul class="a-fr-grid has-cap">' + list.map( function ( it ) { return frTile( it, fid ); } ).join( '' ) + '</ul>' : ( ! fr.d && ! fr.err ) || ( fr.d && ! fr.live ) ? frSkel() : fr.err ? '' : '<p class="muted a-fr-none">' + __( 'No photos yet.', 'stubli' ) + '</p>' );
			// Where the row of tabs was slid to stays when the page is drawn again (a tab tapped at its end).
			var tr = $( '.a-fr-tabs[data-a-tabs]' ); tabEdges.keep = tr ? tr.scrollLeft : 0;
			var card = d ? profCard( { name: name, pronouns: prof && prof.pronouns, avatar: ( prof && prof.avatar ) || d.avatar, host: d.address || hostOf( d.site_url ), cover: prof && prof.cover, link: prof && prof.link,
				bio: bio ? '<p class="a-you-bio a-fr-bio">' + esc( unent( bio ) ) + '</p>' : '' }, frActs( d, fid, name, 'btns' ),
				frBy( d ) + ( prof && prof.on_break ? '<p class="a-help a-prof-break">' + esc( _f( __( '%s is taking a break from comments.', 'stubli' ), name ) ) + '</p>' : '' ) ) : '';
			root.innerHTML = head + '<main class="a-main a-fr a-prof' + ( arrive ? ' is-arrive' : '' ) + '" id="main">' + notice +
				( d ? '<div data-fr-cards' + profColour( prof && prof.colour ) + '>' + stackHtml( [ { bio: true } ].concat( deck ), fr.ci, card, { reply: function ( k ) { return cardLink( k, __( 'Reply to this', 'stubli' ) ); }, help: function () { return prof.can_ask ? cardLink( 's', __( 'Ask for help', 'stubli' ) ) : ''; } } ) + '</div>' + frActs( d, fid, name ) +
					( prof && prof.moved_to ? '<p class="a-notice calm">' + _f( esc( __( 'This Stubli has moved to %s.', 'stubli' ) ), '<a href="' + esc( prof.moved_to ) + '" target="_blank" rel="noopener">' + esc( hostOf( prof.moved_to ) ) + '</a>' ) + '</p>' : '' ) + frLatest( fid, d ) :
					! fr.err ? '<div class="a-stack"><section class="a-pcard a-pcard-bio a-fr-head-wait" data-pos="0" aria-hidden="true"><div class="a-prof-head"><span class="a-av"></span><span class="a-fr-who"><span></span><span></span></span></div></section></div>' : '' ) +
				row + panel + ( list.length && ! fr.d && ! fr.err ? '<p class="sr" role="status">' + __( 'Loading…', 'stubli' ) + '</p>' : '' ) + '</main>';
			if ( tabs ) { tabEdges(); }
			bindFolds(); frKeep( fid );
			bindStack( function () { return fr.ci; }, function ( v ) { fr.ci = v; } );
			var wk = $( '[data-fr-week]' ); if ( wk ) { wk.addEventListener( 'click', function () { fr.week = ! fr.week; frRedraw( fid ); var nb = $( '[data-fr-week]' ); if ( nb ) { nb.focus( { preventScroll: true } ); } } ); }
			var wa = $( '[data-fr-week-all]' ); if ( wa ) { wa.addEventListener( 'click', function () { fr.week = false; fr.tab = 'all'; frRedraw( fid ); var nb = $( '[data-fr-tab="all"]' ); if ( nb ) { nb.focus(); } } ); }
			$$( '[data-fr-tab]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
				if ( fr.tab !== b.dataset.frTab ) { fr.jall = false; }
				fr.tab = b.dataset.frTab; frRedraw( fid );
				var nb = $( '[data-fr-tab="' + fr.tab + '"]' ); if ( nb ) { nb.focus( { preventScroll: true } ); }
			} ); } );
			$$( '[data-fr-topic]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { fr.topic = +b.dataset.frTopic; frRedraw( fid ); var nb = $( '[data-fr-topic="' + fr.topic + '"]' ); if ( nb ) { nb.focus( { preventScroll: true } ); } } ); } );
			// Latest's This week, All entries, kinds in their Library, signing their guest book (0.69.0).
			$$( '[data-fr-jall]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { fr.jall = b.dataset.frJall === '1'; frRedraw( fid ); var nb = $( fr.jall ? '[data-fr-jall="0"]' : '[data-fr-jall="1"]' ); if ( nb ) { nb.focus( { preventScroll: true } ); } } ); } );
			$$( '[data-fr-lkind]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { fr.lkind = b.dataset.frLkind; frRedraw( fid ); var nb = $( '[data-fr-lkind="' + fr.lkind + '"]' ); if ( nb ) { nb.focus( { preventScroll: true } ); } } ); } );
			if ( key === 'guestbook' ) { bindGbSign( fid, frTabUrl( 'guestbook', d && d.site_url ) ); bindGbMine( fid, name ); }
			var mb = $( '[data-fr-more]' ); if ( mb ) { mb.addEventListener( 'click', function () { frTabLoad( fid, key, true ); frRedraw( fid ); } ); }
			$$( '[data-fr-tab-retry]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
				var k = b.dataset.frTabRetry;
				if ( fr.tabs[ k ] && fr.tabs[ k ].why ) { delete fr.tabs[ k ]; } else { fr.live = null; frLive( fid ); }
				frRedraw( fid );
			} ); } );
			// A thing in their Library opens their Library screen with it chosen, where you can ask for it (0.47.0).
			$$( '[data-fr-lib]' ).forEach( function ( a ) { a.addEventListener( 'click', function () { var t = fr.tabs.library; lib.of = t && t.d; lib.ofKind = 'all'; lib.ofSel = +a.dataset.frLib; }, true ); } );
		}
		bindFrActs( fid, name, back );
		var rt = $( '[data-fr-retry]' ); if ( rt ) { rt.addEventListener( 'click', function () { fr.err = ''; if ( fr.live && /^(offline|unreachable)$/.test( fr.live.why ) ) { fr.live = null; fr.tabs = {}; } frLoad( fid ); viewFriend( fid, iid ); } ); }
	}
	window.addEventListener( 'online', function () { if ( ( fr.err || ( fr.live && fr.live.why === 'offline' ) ) && /^#friend\//.test( location.hash ) ) { fr.err = ''; fr.live = null; fr.tabs = {}; frLoad( fr.id ); frRedraw( fr.id ); } } );

	function bindInvite() {
		var b = $( '[data-invite]' ), out = $( '[data-invite-out]' );
		if ( ! b ) { return; }
		b.addEventListener( 'click', function () {
			b.disabled = true; b.textContent = __( 'Creating…', 'stubli' );
			send( 'POST', 'invites', {} ).then( function ( r ) {
				if ( B.firstDay ) { B.firstDay.invited = true; }
				out.innerHTML = ( '<label class="sr" for="a-inv">' + __( 'Invite link', 'stubli' ) + '</label><input id="a-inv" class="a-field" readonly value="' ) + esc( r.url ) + '">' +
					'<div class="a-actions" style="margin-top:8px">' + ( navigator.share ? ( '<button type="button" class="a-btn" data-inv-share>' + __( 'Share…', 'stubli' ) + '</button>' ) : '' ) + ( '<button type="button" class="a-btn quiet" data-inv-copy>' + __( 'Copy link', 'stubli' ) + '</button></div><p class="a-help" aria-live="polite" data-inv-msg></p>' );
				b.hidden = true;
				var f = $( '#a-inv' ), m = $( '[data-inv-msg]' );
				f.addEventListener( 'focus', function () { f.select(); } );
				$( '[data-inv-copy]' ).addEventListener( 'click', function () {
					var ok = function () { m.textContent = __( 'Copied. Send it to one friend.', 'stubli' ); };
					if ( navigator.clipboard ) { navigator.clipboard.writeText( r.url ).then( ok, function () { f.select(); m.textContent = __( 'Select the link and copy it.', 'stubli' ); } ); } else { f.select(); document.execCommand( 'copy' ); ok(); }
				} );
				var sh = $( '[data-inv-share]' );
				if ( sh ) { sh.addEventListener( 'click', function () { navigator.share( { title: __( 'Join me on Stubli', 'stubli' ), text: __( 'I made you an invite to Stubli, a calm place for photos.', 'stubli' ), url: r.url } ).catch( function () {} ); } ); }
			}, function ( e ) {
				b.disabled = false; b.textContent = __( 'Create an invite link', 'stubli' );
				out.innerHTML = '<div class="a-notice" role="alert"><p>' + esc( e.message ) + '</p></div>';
			} );
		} );
	}



	/* ── Discover: friends of friends ── */
	var disc = { loaded: false, list: [], followed: {}, i: 0 };
	function viewDiscover() {
		renderDiscover();
		disc.error = '';
		send( 'GET', 'discover', null ).then( function ( l ) { disc.list = Array.isArray( l ) ? l : []; disc.loaded = true; disc.error = ''; }, function ( e ) { disc.loaded = true; disc.error = ( e && e.message ) || __( 'Couldn\'t load suggestions.', 'stubli' ); } ).then( function () { if ( /^#discover(\/unfollow\/|$)/.test( location.hash ) ) { renderDiscover(); } } );
	}
	function viaText( v ) { return v.length > 2 ? _f( __( '%s and %s more', 'stubli' ), v.slice( 0, 2 ).join( ', ' ), v.length - 2 ) : v.length === 2 ? _f( __( '%s and %s', 'stubli' ), v[ 0 ], v[ 1 ] ) : v.join( '' ); }
	function renderDiscover() {
		var body;
		if ( ! disc.loaded ) {
			body = ( '<div class="a-feed-skel" aria-hidden="true"><span style="height:220px"></span><span style="height:220px"></span></div><p class="sr" role="status">' + __( 'Loading…', 'stubli' ) + '</p>' );
		} else if ( disc.error ) {
			body = '<div class="a-notice" role="alert"><p>' + esc( disc.error ) + ( '</p><button type="button" class="a-btn quiet" data-disc-retry>' + __( 'Try again', 'stubli' ) + '</button></div>' );
		} else if ( ! disc.list.length ) {
			body = ( '<p class="muted">' + __( 'No suggestions yet. They come from the public lists of the people you follow, so they appear once you follow a few people who share theirs.', 'stubli' ) + '</p>' );
		} else {
			var at = Math.min( disc.i, disc.list.length );
			body = at >= disc.list.length ? '<div class="a-end">' + sky( 28 ) + ( '<strong>' + __( 'That\'s everyone for now', 'stubli' ) + '</strong><span class="muted">' + __( 'New suggestions come as the people you follow follow others.', 'stubli' ) + '</span><button type="button" class="a-text-btn" data-disc-again>' + __( 'See them again', 'stubli' ) + '</button></div>' ) : [ disc.list[ at ] ].map( function ( s ) {
				var host = hostOf( s.url ), done = disc.followed[ s.url ], pr = s.prompts && s.prompts[ 0 ];
				return '<article class="a-card a-disc">' +
					'<div class="a-wait-head">' + ( s.avatar ? '<img src="' + esc( s.avatar ) + '" alt="" width="40" height="40">' : '<span class="a-av"></span>' ) +
					'<span><a href="' + esc( s.url ) + '"><strong>' + esc( s.name || host ) + '</strong></a> <span class="muted">' + esc( host ) + '</span><span class="muted small a-ctx">' + _f( __( 'Followed by %s', 'stubli' ), esc( viaText( s.via ) ) ) + '</span></span>' +
					'<button type="button" class="a-btn' + ( done ? ' quiet' : '' ) + ' a-disc-follow" data-disc="' + esc( s.url ) + '"' + ( done ? ' disabled' : '' ) + '>' + ( done ? __( 'Following', 'stubli' ) : __( 'Follow', 'stubli' ) ) + '</button></div>' +
					( s.bio ? '<p class="a-disc-bio">' + esc( s.bio ) + '</p>' : '' ) +
					( pr ? '<div class="a-pcard a-disc-card"><p class="a-pcard-q">' + esc( pr.q ) + '</p><p class="a-pcard-a">' + esc( pr.a ) + '</p><a class="a-text-btn a-pcard-reply" href="' + esc( B.home + 'app/?act=1&do=note&p=0&url=' + encodeURIComponent( s.url ) ) + ( '">' + __( 'Reply to this', 'stubli' ) + '</a></div>' ) : '' ) +
					( s.recent && s.recent.length ? '<div class="a-wn-thumbs">' + s.recent.map( function ( r ) { return '<a href="' + esc( r.link ) + '"><img src="' + esc( r.url ) + '" alt="' + esc( r.note ? _f( __( 'Photo with a content note: %s', 'stubli' ), r.note ) : r.alt ) + '" loading="lazy"' + ( r.note ? ' class="is-noted"' : '' ) + '></a>'; } ).join( '' ) + '</div>' : '' ) +
					'<p class="a-help" data-disc-msg="' + esc( s.url ) + '" aria-live="polite"></p>' +
					'<div class="a-actions"><button type="button" class="a-btn quiet" data-disc-next>' + ( done ? __( 'Next', 'stubli' ) : __( 'Not now', 'stubli' ) ) + '</button></div></article>' +
					'<p class="muted small" style="text-align:center">' + _f( __( '%s of %s', 'stubli' ), at + 1, disc.list.length ) + '</p>';
			} ).join( '' );
		}
		// Following (People until 0.83.0): the people you follow, then people they follow; bringing more in is behind +.
		// It opens over the tab you were on (0.66.0, audit M1): Back, its name, and that tab stays lit.
		// Home already asked who you follow: its answer draws the list at once, until this screen's own comes.
		if ( ! pp.loaded && ! pp.list.length ) { pp.list = ( feed.follows || [] ).slice(); }
		var nobody = pp.loaded && ! pp.list.length;
		root.innerHTML = arrangeHead( tmPrev() || ( TABS.indexOf( tm.cur ) > -1 ? '#' + tm.cur : cameFrom ), __( 'Following', 'stubli' ), nobody ? '' : '<a class="a-text-btn" href="#discover/add" aria-label="' + esc( __( 'Add people', 'stubli' ) ) + '">' + icon( 'add', 24 ) + '</a>' ) + '<main class="a-main a-people-page" id="main">' +
			peopleCard() + ( nobody ? addPeopleCards() :
			( '<h2 class="a-caps" style="margin-top:22px">' + __( 'Discover', 'stubli' ) + '</h2><p class="muted" style="margin:-2px 0 14px">' + __( 'Sites followed by people you follow. No rankings, no algorithm: the newest photos come first.', 'stubli' ) + '</p>' ) +
			body ) + '</main>';
		bindInvite(); bindPeople(); bindFriend();
		if ( ! pp.loaded && ! pp.loading ) { pp.loading = true; send( 'GET', 'follows', null ).then( function ( r ) { pp.list = Array.isArray( r ) ? r : []; pp.loaded = true; pp.loading = false; if ( $( '[data-people]' ) ) { if ( pp.list.length ) { redrawPeople(); } else { renderDiscover(); } } }, function () { pp.loading = false; } ); }
		var dr = $( '[data-disc-retry]' ); if ( dr ) { dr.addEventListener( 'click', function () { disc.loaded = false; viewDiscover(); } ); }
		var dn = $( '[data-disc-next]' ); if ( dn ) { dn.addEventListener( 'click', function () { disc.i++; renderDiscover(); var h = $( '.a-disc strong, .a-end strong' ); if ( h ) { h.setAttribute( 'tabindex', '-1' ); h.focus(); } } ); }
		var da = $( '[data-disc-again]' ); if ( da ) { da.addEventListener( 'click', function () { disc.i = 0; renderDiscover(); } ); }
		bindFollow();
		$$( '[data-disc]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				var url = b.dataset.disc, m = $( '[data-disc-msg="' + url + '"]' );
				b.disabled = true; b.textContent = __( 'Following…', 'stubli' );
				send( 'POST', 'follows', { url: url } ).then( function () {
					disc.followed[ url ] = true; feed.loaded = false; b.textContent = __( 'Following', 'stubli' ); b.classList.add( 'quiet' );
					m.textContent = __( 'Their new photos will appear in Home.', 'stubli' );
				}, function ( e ) { b.disabled = false; b.textContent = __( 'Follow', 'stubli' ); m.textContent = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); } );
			} );
		} );
	}

	/* ── News from Stubli (0.53.0): opt-in notes from Celestine, one card at a time ── */
	var nw = { on: false, asked: true, items: [], msg: '', busy: false };
	function loadNews() {
		return send( 'GET', 'news/mine', null ).then( function ( r ) { nw.on = !! r.on; nw.asked = !! r.asked; nw.items = r.items || []; }, function () { nw.items = []; } );
	}
	function newsSet( changes, msg ) {
		nw.busy = true;
		return send( 'POST', 'news/mine', changes ).then( function ( r ) { nw.on = !! r.on; nw.asked = !! r.asked; nw.items = r.items || []; nw.busy = false; nw.msg = msg || ''; }, function ( e ) { nw.busy = false; nw.msg = e.message; } );
	}
	var NEWS_WHY = function () { return __( 'A short note now and then about new features and safety updates. Your Stubli checks stubli.app once a day and sends nothing about you or your visitors.', 'stubli' ); };
	function newsHtml() {
		// Owners from before 0.53.0 never saw the setup question: ask once here.
		if ( ! nw.asked && B.setupDone ) {
			return '<section class="a-card a-news" aria-labelledby="a-news-ask"><p class="a-news-k">' + __( 'News from Stubli', 'stubli' ) + '</p><h2 id="a-news-ask">' + __( 'Get news from Stubli?', 'stubli' ) + '</h2><p class="muted">' + esc( NEWS_WHY() ) + '</p>' +
				'<div class="a-actions"><button type="button" class="a-btn" data-news-ask="1"' + ( nw.busy ? ' disabled' : '' ) + '>' + __( 'Yes, get news', 'stubli' ) + '</button><button type="button" class="a-btn quiet" data-news-ask="0"' + ( nw.busy ? ' disabled' : '' ) + '>' + __( 'Not now', 'stubli' ) + '</button></div></section>';
		}
		var n = nw.items[ 0 ];
		var said = nw.msg ? '<p class="a-help" role="status">' + esc( nw.msg ) + '</p>' : '';
		if ( ! n ) { return said; }
		return '<section class="a-card a-news' + ( n.kind === 'safety' ? ' is-safety' : '' ) + '" aria-labelledby="a-news-h"><p class="a-news-k">' + ( n.kind === 'safety' ? __( 'Safety update from Stubli', 'stubli' ) : __( 'News from Stubli', 'stubli' ) ) + '</p>' +
			'<h2 id="a-news-h">' + esc( n.title ) + '</h2>' + ( n.text ? '<p>' + esc( n.text ) + '</p>' : '' ) +
			'<div class="a-actions">' + ( n.link ? '<a class="a-btn quiet" href="' + esc( n.link ) + '" target="_blank" rel="noopener">' + __( 'Read more', 'stubli' ) + '</a>' : '' ) + '<button type="button" class="a-btn quiet" data-news-gone="' + esc( n.id ) + '">' + __( 'Got it', 'stubli' ) + '</button></div></section>' + said;
	}
	function bindNews( redraw ) {
		$$( '[data-news-ask]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var yes = b.dataset.newsAsk === '1';
			newsSet( { on: yes }, yes ? __( 'News is on. You can turn it off in Profile → Settings.', 'stubli' ) : __( 'No news, then. You can turn it on in Profile → Settings.', 'stubli' ) ).then( redraw );
		} ); } );
		$$( '[data-news-gone]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { b.disabled = true; newsSet( { dismiss: b.dataset.newsGone } ).then( redraw ); } ); } );
		var t = $( '[data-news-on]' );
		if ( t ) { t.addEventListener( 'change', function () { newsSet( { on: t.checked }, t.checked ? __( 'News is on.', 'stubli' ) : __( 'News is off. Your Stubli no longer checks stubli.app for news.', 'stubli' ) ).then( redraw ); } ); }
	}
	function newsCard() {
		return '<section class="a-card"><h2>' + __( 'News from Stubli', 'stubli' ) + '</h2>' +
			'<label class="a-check"><span><strong>' + __( 'Get news from Stubli', 'stubli' ) + '</strong><span class="muted small">' + esc( NEWS_WHY() ) + '</span></span><input type="checkbox" class="a-switch" role="switch" data-news-on' + ( nw.on ? ' checked' : '' ) + ( nw.busy ? ' disabled' : '' ) + '></label>' +
			( nw.msg ? '<p class="a-help" role="status">' + esc( nw.msg ) + '</p>' : '' ) + '</section>';
	}

	/* ── Anonymous counts, in Settings (0.79.0; a screen of their own since 0.84.0): the switch, and exactly what's sent ── */
	var cn = { on: false, loaded: false, loading: false, busy: false, msg: '', message: null, last: 0 };
	function loadCounts() {
		return send( 'GET', 'counts/mine', null ).then( function ( r ) { cn.on = !! r.on; cn.message = r.message; cn.last = r.last || 0; cn.loaded = true; }, function () { cn.loaded = true; } );
	}
	function countsLines( m ) {
		var yes = function ( v ) { return v ? __( 'yes', 'stubli' ) : __( 'no', 'stubli' ); }, p = m.parts || {};
		return [
			[ __( 'Random site number', 'stubli' ), m.id ],
			[ __( 'Stubli version', 'stubli' ), m.stubli ],
			[ __( 'WordPress version', 'stubli' ), m.wp ],
			[ __( 'PHP version', 'stubli' ), m.php ],
			[ __( 'Language', 'stubli' ), m.lang ],
			[ __( 'Host', 'stubli' ), m.host === 'wpcom' ? 'WordPress.com' : __( 'Other', 'stubli' ) ],
			[ __( 'Posts in the last 7 days', 'stubli' ), m.posts ],
			[ __( 'People you follow', 'stubli' ), m.follows ],
			[ __( 'Library on', 'stubli' ), yes( p.library ) ],
			[ __( 'Journal used', 'stubli' ), yes( p.journal ) ],
			[ __( 'Guest book open to visitors', 'stubli' ), yes( p.guestbook ) ],
			[ __( 'News from Stubli on', 'stubli' ), yes( p.news ) ],
			[ __( 'Made with Stubli line on', 'stubli' ), yes( p.credit ) ],
			[ __( 'Daily summary by email', 'stubli' ), yes( p.email ) ],
			[ __( 'Reading mode', 'stubli' ), m.mode === 'paper' ? __( 'Paper', 'stubli' ) : __( 'Light', 'stubli' ) ],
			[ __( 'Setup finished', 'stubli' ), yes( m.setup ) ]
		].map( function ( l ) { return '<dt>' + esc( l[ 0 ] ) + '</dt><dd>' + esc( String( l[ 1 ] || '' ).replace( /^(\d+)-(\d+)$/, '$1–$2' ) ) + '</dd>'; } ).join( '' );
	}
	function countsCard() {
		return '<section class="a-card a-counts"><h2>' + __( 'Help make Stubli better', 'stubli' ) + '</h2>' +
			'<label class="a-check"><span><strong>' + __( 'Share anonymous counts', 'stubli' ) + '</strong><span class="muted small">' + esc( COUNTS_WHY() + ' ' + COUNTS_FOR() ) + '</span></span><input type="checkbox" class="a-switch" role="switch" data-counts-on' + ( cn.on ? ' checked' : '' ) + ( cn.busy || ! cn.loaded ? ' disabled' : '' ) + '></label>' +
			( cn.message ? '<details class="a-counts-what"><summary>' + __( 'See exactly what\'s sent', 'stubli' ) + '</summary><dl>' + countsLines( cn.message ) + '</dl><p class="a-help">' + __( 'Never your site\'s address, names, emails, posts, photos or anything about your visitors.', 'stubli' ) + ' <a href="https://stubli.app/privacy/" target="_blank" rel="noopener">' + __( 'Privacy', 'stubli' ) + '</a></p></details>' : '' ) +
			( cn.msg ? '<p class="a-help" role="status">' + esc( cn.msg ) + '</p>' : '' ) + '</section>';
	}
	function countsJump() {
		var w = $( '.a-counts-what' );
		if ( ! cn.jump || ! w ) { return; }
		cn.jump = false; w.open = true;
	}
	// "See exactly what's sent" on Home's invitation: caught here, so it works however often Home is drawn again.
	document.addEventListener( 'click', function ( ev ) { if ( ev.target && ev.target.closest && ev.target.closest( '[data-ca-what]' ) ) { cn.jump = true; } }, true );
	function bindCounts( redraw ) {
		var t = $( '[data-counts-on]' );
		if ( ! t ) { return; }
		t.addEventListener( 'change', function () {
			var on = t.checked; cn.busy = true; B.countsAsk = false;
			send( 'POST', 'counts/mine', { on: on } ).then( function ( r ) {
				cn.on = !! r.on; cn.message = r.message; cn.busy = false;
				cn.msg = on ? __( 'Thank you. Your first counts go out within a day, then once a week.', 'stubli' ) : __( 'Off. Nothing more will be sent, and your site\'s random number is gone.', 'stubli' );
				redraw();
			}, function ( e ) { cn.busy = false; cn.msg = e.message; redraw(); } );
		} );
	}

	/* ── Tell a friend about Stubli (0.53.0): the owner shares a link; Stubli sends nothing ── */
	function friendLink() {
		var first = String( B.ownerFirst || B.name || '' ).trim().split( /\s+/ )[ 0 ] || '';
		return 'https://stubli.app/get-started/' + ( first ? '?friend=' + encodeURIComponent( first ) : '' );
	}
	function friendText() { return __( 'I made my own little website with Stubli for photos, a journal and friends. No ads, no feed. Make yours:', 'stubli' ); }
	function friendCard() {
		return '<section class="a-card a-tellfriend"><h2>' + __( 'Tell a friend about Stubli', 'stubli' ) + '</h2><p class="muted">' + __( 'Share a link to make their own Stubli. Stubli doesn\'t see who you send it to.', 'stubli' ) + '</p>' +
			// One green button on People (0.78.0, iPhone check): the invite's. Where the phone can share, one quiet Share
			// (its sheet has Copy and Mail); elsewhere Copy link and Email.
			'<div class="a-actions">' + ( navigator.share ? '<button type="button" class="a-btn quiet" data-friend-share>' + __( 'Share', 'stubli' ) + '</button>' :
			'<button type="button" class="a-btn quiet" data-friend-copy>' + __( 'Copy link', 'stubli' ) + '</button>' +
			'<a class="a-btn quiet" href="mailto:?subject=' + encodeURIComponent( __( 'Stubli', 'stubli' ) ) + '&body=' + encodeURIComponent( friendText() + ' ' + friendLink() ) + '">' + __( 'Email', 'stubli' ) + '</a>' ) + '</div>' +
			'<p class="a-help" role="status" data-friend-msg></p></section>';
	}
	function bindFriend() {
		var m = function ( t ) { $$( '[data-friend-msg]' ).forEach( function ( x ) { x.textContent = t; } ); };
		$$( '[data-friend-share]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			navigator.share( { text: friendText(), url: friendLink() } ).then( function () {}, function () {} );
		} ); } );
		$$( '[data-friend-copy]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var txt = friendText() + ' ' + friendLink();
			( navigator.clipboard ? navigator.clipboard.writeText( txt ) : Promise.reject() ).then( function () { m( __( 'Copied. Paste it in a message to your friend.', 'stubli' ) ); }, function () { m( txt ); } );
		} ); } );
	}

	/* ── What's new ── */
	var wn = { loaded: false, queue: [], activity: [], items: [], done: {}, seen: +( store.get( 'stubli-wn-seen' ) || 0 ), showLater: false };
	function viewWhatsNew() {
		// Fetched a moment ago, behind Home (0.78.0): shown at once, then asked again.
		if ( ! wn.loaded && wn.fetched ) { wnShown(); }
		renderWhatsNew();
		wnLoad();
	}
	function wnShown() {
		wn.loaded = true; wn.since = wn.seen || ( Date.now() - 86400000 );
		B.waiting = wn.queue.filter( function ( c ) { return ! c.later; } ).length;
	}
	function wnLoad() {
		return wnFetch().then( function () {
			wnShown();
			if ( location.hash === '#whatsnew' ) { renderWhatsNew(); }
			wn.seen = Date.now(); store.set( 'stubli-wn-seen', String( wn.seen ) );
		} );
	}
	// What's new's lists, asked once at a time; marks nothing as seen.
	function wnFetch() {
		if ( wn.fetching ) { return wn.fetching; }
		wn.fetching = Promise.all( [
			send( 'GET', 'queue', null ).then( function ( q ) { wn.queue = Array.isArray( q ) ? q : []; }, function () { wn.queue = []; } ),
			send( 'GET', 'activity', null ).then( function ( a ) { wn.activity = Array.isArray( a ) ? a : []; }, function () { wn.activity = []; } ),
			newestPosts().then( function ( f ) { wn.items = Array.isArray( f ) ? f : []; }, function () { wn.items = []; } ),
			libNews(),
			loadNotes(),
			loadNews()
		] ).then( function () { wn.fetching = null; wn.fetched = Date.now(); } );
		return wn.fetching;
	}
	function hostOf( u ) { return String( u || '' ).replace( /^https?:\/\//, '' ).replace( /\/.*$/, '' ); }
	function renderWhatsNew() {
		var body = '';
		if ( ! wn.loaded ) {
			body = ( '<div class="a-feed-skel" aria-hidden="true"><span style="height:160px"></span><span style="height:160px"></span></div><p class="sr" role="status">' + __( 'Loading…', 'stubli' ) + '</p>' );
		} else {
			body += newsHtml();
			body += libNewsHtml();
			var waiting = wn.queue.filter( function ( c ) { return ! c.later || wn.done[ c.id ]; } );
			var later = wn.queue.filter( function ( c ) { return c.later && ! wn.done[ c.id ]; } );
			var open = waiting.filter( function ( c ) { return ! wn.done[ c.id ]; } ).length;
			body += ( '<h2 class="a-label">' + __( 'Waiting for your OK', 'stubli' ) ) + ( open ? ' · ' + open : '' ) + '</h2>';
			// Many comments from one site: show two, fold the rest.
			var perHost = {}, folded = {}, names = {};
			body += waiting.length ? waiting.map( function ( c ) {
				var h = hostOf( c.author.url );
				names[ h ] = names[ h ] || unent( c.author.name || '' ) || h;
				perHost[ h ] = ( perHost[ h ] || 0 ) + 1;
				if ( perHost[ h ] > 2 && ! ( wn.expand || {} )[ h ] && ! wn.done[ c.id ] ) { folded[ h ] = ( folded[ h ] || 0 ) + 1; return ''; }
				return waitCard( c );
			} ).join( '' ) + Object.keys( folded ).map( function ( h ) {
				return '<button type="button" class="a-btn quiet wide" data-wn-more="' + esc( h ) + '">' + _f( __( '%s more from %s', 'stubli' ), folded[ h ], esc( names[ h ] ) ) + '</button>';
			} ).join( '' ) : ( '<p class="muted">' + __( 'Nothing is waiting. Comments from people you follow appear on your page straight away.', 'stubli' ) + '</p>' );
			if ( later.length ) {
				body += '<button type="button" class="a-text-btn" data-later-toggle aria-expanded="' + wn.showLater + '">' + _f( __( 'Set aside · %s', 'stubli' ), later.length ) + '</button>' + ( wn.showLater ? later.map( waitCard ).join( '' ) : '' );
			}
			var fresh = wn.items.filter( function ( i ) { return Date.parse( i.published ) > wn.since; } );
			var groups = {};
			fresh.forEach( function ( i ) { var k = i.list || ''; ( groups[ k ] = groups[ k ] || [] ).push( i ); } );
			var keys = Object.keys( groups ).sort( function ( a, b ) { return ( a === '' ) - ( b === '' ) || a.localeCompare( b ); } );
			body += ( '<h2 class="a-label">' + __( 'From people you follow', 'stubli' ) + '</h2>' );
			body += keys.length ? keys.map( function ( k ) {
				var g = groups[ k ], names = [];
				g.forEach( function ( i ) { var n = String( i.author.name || '' ).split( ' ' )[ 0 ]; if ( names.indexOf( n ) < 0 ) { names.push( n ); } } );
				var who = names.length > 2 ? _f( __( '%s and others', 'stubli' ), names.slice( 0, 2 ).join( ', ' ) ) : names.length === 2 ? _f( __( '%s and %s', 'stubli' ), names[ 0 ], names[ 1 ] ) : names.join( '' );
				return '<section class="a-wn-group"><div class="a-row"><h3 class="a-wn-h"><strong>' + esc( k || __( 'Everyone', 'stubli' ) ) + '</strong> <span class="muted">' + _f( __( '%s new from %s', 'stubli' ), g.length, esc( who ) ) + '</span></h3><a class="a-text-btn" href="#home" data-open-list="' + esc( k ) + ( '">' + __( 'Open', 'stubli' ) + '</a></div>' ) +
					'<div class="a-wn-thumbs">' + g.slice( 0, 3 ).map( function ( i ) { var im = ( i.images && i.images[ 0 ] ) || { url: i.image, alt: '' }; return '<a href="' + esc( +i.follow ? '#friend/' + i.follow + '/' + i.id : i.permalink ) + '"><img src="' + esc( im.url ) + '" alt="' + esc( i.content_note ? i.author.name + ': ' + i.content_note : i.author.name + ( im.alt ? ': ' + im.alt : '' ) ) + '" loading="lazy"' + ( i.content_note ? ' class="is-noted"' : '' ) + '></a>'; } ).join( '' ) + '</div></section>';
			} ).join( '' ) : ( '<p class="muted">' + __( 'Nothing new since your last look.', 'stubli' ) + '</p>' );
			var recent = wn.activity.filter( function ( a ) { return a.status === 'approved' && Date.parse( a.date ) > Date.now() - 14 * 86400000; } ).slice( 0, 12 );
			body += ( '<h2 class="a-label">' + __( 'On your page', 'stubli' ) + '</h2>' );
			body += recent.length ? '<ul class="a-wn-list">' + recent.map( function ( a ) {
				var what = a.where === 'guestbook' ? __( 'signed your guest book', 'stubli' ) : a.where === 'reply' ? __( 'replied to your comment', 'stubli' ) : _f( __( 'commented on %s', 'stubli' ), '<a href="' + esc( a.photo && +a.post ? '#post/' + a.post : a.post_url ) + '">' + esc( unent( a.post_title ) || __( 'your post', 'stubli' ) ) + '</a>' );
				return '<li><strong>' + esc( unent( a.author.name ) ) + '</strong> ' + what + ' <span class="muted">· ' + esc( gentle( a.date ) ) + '</span><span class="a-wn-quote">' + esc( String( a.text || '' ).slice( 0, 140 ) ) + '</span>' + replyBits( a ) + '</li>';
			} ).join( '' ) + '</ul>' : ( '<p class="muted">' + __( 'No new comments or guest book entries in the last two weeks.', 'stubli' ) + '</p>' );
		}
		root.innerHTML = '<main class="a-main" id="main">' + topRow() + ( '<h1 class="a-greet">' + __( 'What\'s new', 'stubli' ) + '</h1><p class="muted" style="margin:-2px 0 6px">' + __( 'Since your last look', 'stubli' ) + '</p>' ) + body + '</main>' + bar( 'whatsnew' );
		$$( '[data-wn-more]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { wn.expand = wn.expand || {}; wn.expand[ b.dataset.wnMore ] = true; renderWhatsNew(); } ); } );
		bindReplies();
		bindNews( function () { if ( location.hash === '#whatsnew' ) { renderWhatsNew(); } } );
		libBindNews();
		var lt = $( '[data-later-toggle]' );
		if ( lt ) { lt.addEventListener( 'click', function () { wn.showLater = ! wn.showLater; renderWhatsNew(); } ); }
		$$( '[data-open-list]' ).forEach( function ( a ) { a.addEventListener( 'click', function () { feed.list = a.dataset.openList; feed.loaded = false; } ); } );
		$$( '[data-wn]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				var id = b.dataset.id, act = b.dataset.wn, c = wn.queue.filter( function ( x ) { return String( x.id ) === id; } )[ 0 ];
				if ( act === 'undo' ) {
					b.disabled = true;
					send( 'DELETE', 'blocks?url=' + encodeURIComponent( wn.done[ id ].blocked ), null ).then( function () { delete wn.done[ id ]; renderWhatsNew(); }, function () { b.disabled = false; } );
					return;
				}
				$$( '[data-id="' + id + '"]' ).forEach( function ( x ) { x.disabled = true; } );
				send( 'POST', 'queue/' + id, { action: act } ).then( function ( r ) {
					wn.done[ id ] = { status: act, blocked: r && r.blocked };
					if ( act === 'later' && c ) { c.later = true; }
					B.waiting = wn.queue.filter( function ( x ) { return ! x.later && ! wn.done[ x.id ]; } ).length;
					renderWhatsNew();
				}, function ( e ) { $$( '[data-id="' + id + '"]' ).forEach( function ( x ) { x.disabled = false; } ); alertIn( id, ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ) ); } );
			} );
		} );
	}
	// Answer a comment on your page (0.45.9): it shows under theirs, and goes to their Stubli.
	function replyBits( a ) {
		if ( a.where === 'reply' ) { return a.post_url ? '<a class="a-text-btn a-wn-act" href="' + esc( a.post_url ) + '">' + __( 'See their post', 'stubli' ) + '</a>' : ''; }
		var r = ( wn.rep = wn.rep || {} )[ a.id ];
		if ( r && r.done ) { return '<p class="a-help a-wn-act" role="status">' + esc( r.done ) + '</p>'; }
		if ( a.replied ) { return '<span class="muted small a-wn-act">' + __( 'You replied', 'stubli' ) + '</span>'; }
		if ( ! r || ! r.open ) { return '<button type="button" class="a-text-btn a-wn-act" data-wn-reply="' + a.id + '">' + __( 'Reply', 'stubli' ) + '</button>'; }
		return '<div class="a-comment-box a-wn-act"><label class="sr" for="a-wr-' + a.id + '">' + esc( _f( /* translators: %s: the commenter's name */ __( 'Your reply to %s', 'stubli' ), unent( a.author.name ) ) ) + '</label><textarea id="a-wr-' + a.id + '" class="a-textarea" maxlength="1000" rows="3">' + esc( r.text || '' ) + '</textarea>' +
			'<div class="a-row"><button type="button" class="a-btn" data-wn-send="' + a.id + '"' + ( r.busy ? ' disabled' : '' ) + '>' + __( 'Send', 'stubli' ) + '</button><button type="button" class="a-text-btn" data-wn-reply="' + a.id + '">' + __( 'Cancel', 'stubli' ) + '</button></div>' +
			( r.msg ? '<p class="a-help" role="alert">' + esc( r.msg ) + '</p>' : '' ) + '</div>';
	}
	function bindReplies() {
		$$( '[data-wn-reply]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { var id = b.dataset.wnReply, r = wn.rep[ id ] = wn.rep[ id ] || {}; r.open = ! r.open; r.msg = ''; renderWhatsNew(); var t = $( '#a-wr-' + id ); if ( t ) { t.focus(); } } ); } );
		$$( '.a-wn-act textarea' ).forEach( function ( t ) { t.addEventListener( 'input', function () { wn.rep[ t.id.replace( 'a-wr-', '' ) ].text = t.value; } ); } );
		$$( '[data-wn-send]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				var id = b.dataset.wnSend, r = wn.rep[ id ], t = $( '#a-wr-' + id );
				if ( ! t.value.trim() ) { r.msg = __( 'Write a few words first.', 'stubli' ); renderWhatsNew(); return; }
				r.busy = true; b.disabled = true;
				send( 'POST', 'comments/' + id + '/reply', { text: t.value.trim() } ).then( function ( res ) {
					r.busy = false; r.open = false;
					r.done = res.status === 'sent' ? __( 'Replied. It\'s under their comment on your page, and on its way to their Stubli.', 'stubli' ) : res.status === 'local' ? __( 'Replied. It\'s under their comment on your page.', 'stubli' ) : __( 'Replied. It\'s under their comment on your page. Their Stubli didn\'t answer yet; we\'ll keep trying.', 'stubli' );
					wn.activity.forEach( function ( x ) { if ( String( x.id ) === String( id ) ) { x.replied = true; } } );
					renderWhatsNew();
				}, function ( e ) { r.busy = false; r.msg = ( e && e.message ) || __( 'That didn\'t work. Try again.', 'stubli' ); renderWhatsNew(); } );
			} );
		} );
	}
	function alertIn( id, text ) { var card = $( '[data-card="' + id + '"]' ); if ( card ) { card.insertAdjacentHTML( 'beforeend', '<p class="a-help" role="alert">' + esc( text ) + '</p>' ); } }
	// Hosts take a set number of files per upload (usually 20) and each video sends a cover picture too (0.45.15).
	function tooManyFiles( n ) {
		return _f( __( 'Your host takes up to %s files at once, and each video sends a cover picture as well, so this is %s. Remove a few, or share some videos in a separate post.', 'stubli' ), B.maxFiles, n );
	}
	function waitCard( c ) {
		var d = wn.done[ c.id ], host = hostOf( c.author.url );
		// Signed without a Stubli (0.45.15): no site to name or block, so it's blocked by a one-way code instead.
		var guest = !! c.author.guest;
		var ctx = ( c.where === 'guestbook' ? __( 'Guest book', 'stubli' ) : ( c.post && c.post.title ? _f( __( 'Comment on %s', 'stubli' ), unent( c.post.title ) ) : __( 'Comment on your post', 'stubli' ) ) ) + ( guest ? ' · ' + ( c.author.from ? _f( __( 'from %s, signed without a Stubli', 'stubli' ), c.author.from ) : __( 'signed without a Stubli', 'stubli' ) ) : '' ) + ( c.via ? ' ' + _f( __( '· followed by %s', 'stubli' ), c.via ) : '' );
		if ( d ) {
			var msg = d.status === 'show' ? __( 'Shown on your page.', 'stubli' ) : d.status === 'later' ? __( 'Set aside. It stays hidden; you\'ll find it under Set aside.', 'stubli' ) : guest ? __( 'Blocked quietly. Nothing more from them will arrive, and they aren\'t told.', 'stubli' ) : _f( __( 'Blocked quietly. Nothing from %s will show here, and they aren\'t told.', 'stubli' ), host );
			return '<div class="a-card a-wait is-done" data-card="' + c.id + '"><p role="status" style="margin:0">' + esc( msg ) + '</p>' + ( d.status === 'block' && ! guest ? '<button type="button" class="a-text-btn" data-wn="undo" data-id="' + c.id + ( '">' + __( 'Undo', 'stubli' ) + '</button>' ) : '' ) + '</div>';
		}
		return '<div class="a-card a-wait" data-card="' + c.id + '"><div class="a-wait-head">' + face( c.author.avatar, c.author.name, 36 ) +
			'<span><strong>' + esc( unent( c.author.name ) ) + '</strong> <span class="muted">' + esc( host ) + '</span><span class="muted small a-ctx">' + esc( ctx ) + '</span></span></div>' +
			'<p class="a-wait-text">' + esc( c.text ) + '</p>' +
			'<div class="a-wait-acts"><button type="button" class="a-btn" data-wn="show" data-id="' + c.id + ( '">' + __( 'Show it', 'stubli' ) + '</button>' ) + ( c.later ? '' : '<button type="button" class="a-btn quiet" data-wn="later" data-id="' + c.id + ( '">' + __( 'Not now', 'stubli' ) + '</button>' ) ) +
			'<button type="button" class="a-text-btn a-block" data-wn="block" data-id="' + c.id + '">' + ( guest ? __( 'Block', 'stubli' ) : __( 'Block this site', 'stubli' ) ) + '</button></div></div>';
	}

	/* ── Setup wizard (DESIGN §13): Hello · Interests · Look · Your people · Ready ── */
	var STEPS = [ __( 'Hello', 'stubli' ), __( 'Interests', 'stubli' ), __( 'Look', 'stubli' ), __( 'Your people', 'stubli' ), __( 'Ready', 'stubli' ) ];
	var MODE_HINTS = {
		light: __( 'Bright linen and ink, like a fresh page.', 'stubli' ),
		paper: __( 'Warm paper with a book font for reading.', 'stubli' )
	};
	var su = { loaded: false, d: null, step: 0, busy: false, error: '', picked: [], own: '', sugg: null, ticks: {}, photoBusy: false, photoMsg: '' };
	function viewSetup() {
		if ( su.loaded ) { return renderSetup(); }
		if ( su.loading ) { return; }
		su.loading = true;
		root.innerHTML = '<main class="a-main" id="main">' + topRow() + ( '<div class="a-feed-skel" aria-hidden="true"><span style="height:280px"></span></div><p class="sr" role="status">' + __( 'Loading…', 'stubli' ) + '</p></main>' );
		send( 'GET', 'setup', null ).then( function ( d ) {
			// Answers brought from stubli.app: save them once, if the setup hasn't got that far yet.
			var pm = null;
			try { pm = JSON.parse( store.get( 'stubli-pending-me' ) || 'null' ); } catch ( x ) {}
			store.del( 'stubli-pending-me' );
			if ( ! pm || d.done || ( d.step || 0 ) >= 3 || 'string' !== typeof pm.n || ! pm.n.trim() ) { return d; }
			var c = { name: pm.n.trim().slice( 0, 60 ), interests: Array.isArray( pm.l ) ? pm.l.filter( function ( x ) { return 'string' === typeof x; } ).slice( 0, 8 ) : [], step: 3 };
			if ( ( d.accents || [] ).some( function ( a ) { return a.key === pm.c && 'custom' !== a.key; } ) ) { c.accent = pm.c; }
			return send( 'POST', 'setup', c ).catch( function () { return d; } );
		} ).then( function ( d ) {
			su.d = d; su.loaded = true; su.loading = false; su.step = d.done ? 0 : Math.min( 4, d.step || 0 );
			su.picked = d.interests.map( function ( i ) { return i.name; } );
			renderSetup();
			// Opened straight at Your people (Stubli Setup on stubli.app saves the first steps): fetch suggestions too.
			if ( 3 === su.step && ! su.sugg ) { loadSugg(); }
		}, function ( e ) {
			su.loading = false;
			root.innerHTML = '<main class="a-main" id="main"><div class="a-top">' + wordmark() + '</div><div class="a-notice" role="alert"><p>' + esc( e.message ) + ( '</p><a class="a-btn quiet" href="#home">' + __( 'Go to Home', 'stubli' ) + '</a></div></main>' );
		} );
	}
	function accentOf( key ) { return su.d.accents.filter( function ( a ) { return a.key === key; } )[ 0 ] || su.d.accents[ 0 ]; }
	// The named colours, then Any colour (0.57.0, Celestine 22 Nov): the phone's own colour picker. Stubli keeps
	// text on it readable and says so when it had to darken it (Setup::readable()).
	function swatches( d, label ) {
		var own = d.accents.filter( function ( c ) { return c.key === 'custom'; } )[ 0 ], on = d.accent === 'custom';
		return '<div class="a-swatches" role="radiogroup" aria-labelledby="' + label + '">' + d.accents.filter( function ( c ) { return c.key !== 'custom'; } ).map( function ( c ) {
			var sel = c.key === d.accent;
			return '<button type="button" role="radio" aria-checked="' + sel + '" aria-label="' + esc( c.name + ( c.key === 'moss' ? __( ', the Stubli green', 'stubli' ) : '' ) ) + '" data-accent="' + c.key + '" tabindex="' + ( sel ? 0 : -1 ) + '"><span style="background:' + c.hex + '"></span><small>' + esc( c.name ) + '</small></button>';
		} ).join( '' ) +
			'<label class="a-any" role="radio" aria-checked="' + on + '" tabindex="' + ( on ? 0 : -1 ) + '"><span class="a-any-dot' + ( own ? '' : ' is-wheel' ) + '"' + ( own ? ' style="background:' + own.hex + '"' : '' ) + '></span><small>' + __( 'Any colour', 'stubli' ) + '</small>' +
			'<input type="color" class="a-any-in" data-accent-any value="' + esc( own ? own.picked || own.hex : '#4f6a4a' ) + '" aria-label="' + esc( __( 'Pick any colour', 'stubli' ) ) + '"></label></div>' +
			( on && own && own.adjusted ? '<p class="a-help" role="status">' + __( 'We darkened your colour a little so text on it stays readable.', 'stubli' ) + '</p>' : '' );
	}
	function bindAnyColour( save ) {
		var any = $( '[data-accent-any]' );
		if ( ! any ) { return; }
		any.addEventListener( 'change', function () { save( { accent_hex: any.value }, '.a-any' ); } );
		any.closest( '.a-any' ).addEventListener( 'keydown', function ( e ) { if ( e.key === 'Enter' || e.key === ' ' ) { e.preventDefault(); any.click(); } } );
	}
	function applyLook() {
		// The app stays Moss (0.77.0, Celestine 20 Dec 2026: 'follow IG lead'). The colour you pick is for your public
		// page, which the setup preview shows; nothing here changes the app's own colour.
		// The owner's Light or Paper, always: no "Aa" choice from the page overrides it any more (0.62.1).
		document.documentElement.setAttribute( 'data-mode', su.d.mode === 'paper' ? 'paper' : 'light' );
	}
	/* ── Your guest book: the welcome line, and each entry to pin or remove ── */
	var gbk = { loaded: false, entries: [], intro: '', msg: '' };
	function viewGuestbook() {
		if ( ! gbk.loaded ) {
			root.innerHTML = arrangeHead( '#you', __( 'Guest book', 'stubli' ) ) + '<main class="a-main" id="main"><p class="muted" role="status">' + __( 'Loading…', 'stubli' ) + '</p></main>';
			Promise.all( [ send( 'GET', 'guestbook', null ), send( 'GET', 'guestbook/intro', null ) ] ).then( function ( r ) { gbk.entries = r[ 0 ] || []; gbk.intro = r[ 1 ].text || ''; gbk.loaded = true; if ( location.hash === '#guestbook' ) { viewGuestbook(); } }, function ( e ) { toast( e.message ); } );
			return;
		}
		root.innerHTML = arrangeHead( '#you', __( 'Guest book', 'stubli' ) ) + '<main class="a-main" id="main">' +
			'<section class="a-card"><h2>' + __( 'Welcome line', 'stubli' ) + '</h2><p class="muted">' + __( 'A few words at the top of your guest book.', 'stubli' ) + '</p>' +
			'<label class="sr" for="a-gb-intro">' + __( 'Welcome line', 'stubli' ) + '</label><textarea id="a-gb-intro" class="a-field a-grow" rows="2" maxlength="300">' + esc( gbk.intro ) + '</textarea>' +
			'<div class="a-actions" style="margin-top:10px"><button type="button" class="a-btn" data-gb-save>' + __( 'Save', 'stubli' ) + '</button><a class="a-text-btn" href="' + esc( me.p && me.p.guestbook || B.home ) + '">' + __( 'See it on your page', 'stubli' ) + '</a></div><p class="a-help" aria-live="polite" data-gb-msg>' + esc( gbk.msg ) + '</p></section>' +
			'<h2 class="a-caps">' + ( gbk.entries.length === 1 ? __( '1 signature', 'stubli' ) : _f( __( '%s signatures', 'stubli' ), gbk.entries.length ) ) + '</h2>' +
			( gbk.entries.length ? '<ul class="a-gbl" role="list">' + gbk.entries.map( function ( e ) {
				return '<li class="a-gbl-item' + ( e.pinned ? ' is-pinned' : '' ) + '">' + ( e.pinned ? '<span class="a-gbl-pin">' + icon( 'pin', 13 ) + __( 'Pinned', 'stubli' ) + '</span>' : '' ) + '<p class="a-gbl-text">' + esc( unent( e.text ) ) + '</p>' +
					'<div class="a-gbl-sig"><span><strong>' + esc( unent( e.author.name ) ) + '</strong><small class="muted">' + esc( hostOf( e.author.url ) ) + ' · ' + esc( gentle( e.date ) ) + ( e.edited ? ' · ' + __( 'Edited', 'stubli' ) : '' ) + '</small></span>' +
					'<button type="button" class="a-btn quiet" data-gb-pin="' + e.id + '" data-on="' + ( e.pinned ? 1 : 0 ) + '">' + icon( 'pin', 15 ) + ( e.pinned ? __( 'Unpin', 'stubli' ) : __( 'Pin', 'stubli' ) ) + '</button>' +
					'<button type="button" class="a-btn quiet" data-gb-rm="' + e.id + '" aria-label="' + esc( _f( __( 'Remove the entry from %s', 'stubli' ), unent( e.author.name ) ) ) + '">' + __( 'Remove', 'stubli' ) + '</button></div></li>';
			} ).join( '' ) + '</ul>' : '<p class="muted">' + __( 'No signatures yet. When friends sign from their own Stubli, their words appear here.', 'stubli' ) + '</p>' ) +
			'</main>';
		gbk.msg = '';
		var ta = $( '#a-gb-intro' ), fit = function () { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }; fit(); ta.addEventListener( 'input', fit );
		$( '[data-gb-save]' ).addEventListener( 'click', function ( e ) {
			var b = e.currentTarget; b.disabled = true;
			send( 'POST', 'guestbook/intro', { text: ta.value } ).then( function ( r ) { gbk.intro = r.text; gbk.msg = __( 'Saved. Your guest book shows it now.', 'stubli' ); viewGuestbook(); }, function ( er ) { b.disabled = false; $( '[data-gb-msg]' ).textContent = er.message; } );
		} );
		$$( '[data-gb-pin]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			b.disabled = true;
			send( b.dataset.on === '1' ? 'DELETE' : 'POST', 'guestbook/' + b.dataset.gbPin + '/pin', null ).then( function () { gbk.loaded = false; viewGuestbook(); }, function ( er ) { b.disabled = false; toast( er.message ); } );
		} ); } );
		$$( '[data-gb-rm]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var id = b.dataset.gbRm; b.disabled = true;
			send( 'DELETE', 'guestbook/' + id, null ).then( function () {
				gbk.entries = gbk.entries.filter( function ( x ) { return String( x.id ) !== id; } ); viewGuestbook();
				toast( __( 'Entry removed from your guest book.', 'stubli' ), function () { send( 'POST', 'guestbook/' + id + '/restore', {} ).then( function () { gbk.loaded = false; if ( location.hash === '#guestbook' ) { viewGuestbook(); } toast( __( 'It\'s back in your guest book.', 'stubli' ) ); }, function ( er ) { toast( er.message ); } ); } );
			}, function ( er ) { b.disabled = false; toast( er.message ); } );
		} ); } );
	}

	/* ── Favourites (once Your links): places, shops, websites, in optional groups ── */
	var fav = { loaded: false, items: [], groups: [], msg: '', draft: null, at: -1, adding: false, confirm: false, gdraft: null };
	var FAV_MAX = 100, FAV_GROUPS = 12;
	function favLoad( then ) {
		root.innerHTML = arrangeHead( '#you', __( 'Favourites', 'stubli' ) ) + '<main class="a-main" id="main"><p class="muted" role="status">' + __( 'Loading…', 'stubli' ) + '</p></main>';
		Promise.all( [ send( 'GET', 'links', null ), pp.loaded ? Promise.resolve( pp.list ) : send( 'GET', 'follows', null ) ] ).then( function ( r ) {
			fav.items = ( r[ 0 ] && r[ 0 ].items ) || []; fav.groups = ( r[ 0 ] && r[ 0 ].groups ) || [];
			pp.list = Array.isArray( r[ 1 ] ) ? r[ 1 ] : []; pp.loaded = true; fav.loaded = true; then();
		}, function ( e ) { toast( e.message ); } );
	}
	function favSave( items, groups, msg, done ) {
		return send( 'POST', 'links', { items: items, groups: groups } ).then( function ( r ) {
			fav.items = r.items || []; fav.groups = r.groups || []; fav.msg = msg || ''; if ( done ) { done(); }
		}, function ( er ) { toast( er.message ); throw er; } );
	}
	function favSections() {
		var out = [ { group: '', idx: [] } ].concat( fav.groups.map( function ( g ) { return { group: g, idx: [] }; } ) );
		fav.items.forEach( function ( it, i ) { var k = fav.groups.indexOf( it.group ) + 1; out[ k ].idx.push( i ); } );
		return out.filter( function ( s ) { return s.idx.length; } );
	}
	/* ── Library (0.46.0, Celestine 9–10 Nov): the things you're happy to lend. 0.47.0: games, tools and more; Now reading; friends only ── */
	var lib = { loaded: false, settings: { on: false, area: '', handover: '' }, books: [], people: [], msg: '', found: null, scanning: null, kind: 'all', photo: null, of: null, news: { incoming: [], borrowed: [] }, find: { q: '', kind: '', res: null, busy: false, err: '', open: '', msg: '' } };
	// Asking to borrow between Stublis (0.48.0): requests that came in, and what you asked for or have.
	function libNews() {
		return send( 'GET', 'library/news' ).then( function ( r ) { lib.news = r && r.incoming ? r : { incoming: [], borrowed: [] }; return lib.news; }, function () { return lib.news; } );
	}
	function libFirst( n ) { return unent( String( n || '' ).split( /\s+/ )[ 0 ] ); }
	var LIB_READING = 3;
	function libKinds() {
		return [
			[ 'book', __( 'A book', 'stubli' ), __( 'Scan the barcode, type the number, or by hand', 'stubli' ), __( 'Books', 'stubli' ), __( 'Book', 'stubli' ), '📖' ],
			[ 'game', __( 'A game', 'stubli' ), __( 'Board games, card games, puzzles', 'stubli' ), __( 'Games', 'stubli' ), __( 'Game', 'stubli' ), '🎲' ],
			[ 'tool', __( 'A tool', 'stubli' ), __( 'Drills, ladders, garden tools', 'stubli' ), __( 'Tools', 'stubli' ), __( 'Tool', 'stubli' ), '🔧' ],
			[ 'electronics', __( 'Electronics', 'stubli' ), __( 'Cameras, projectors, speakers', 'stubli' ), __( 'Electronics', 'stubli' ), __( 'Electronics', 'stubli' ), '🔌' ],
			[ 'skill', __( 'A skill', 'stubli' ), __( 'Something you can help with', 'stubli' ), __( 'Skills', 'stubli' ), __( 'Skill', 'stubli' ), '🤝' ],
			[ 'other', __( 'Something else', 'stubli' ), __( 'A tent, a fondue set, a sewing machine', 'stubli' ), __( 'Other things', 'stubli' ), __( 'Something else', 'stubli' ), '✦' ]
		];
	}
	function libKind( k ) { return libKinds().filter( function ( x ) { return x[ 0 ] === k; } )[ 0 ] || libKinds()[ 0 ]; }
	function libLoad( then ) {
		send( 'GET', 'library' ).then( function ( r ) { lib.loaded = true; lib.settings = r.settings; lib.books = r.books || []; lib.people = r.people || []; B.library = !! r.settings.on; then(); }, function ( e ) { root.innerHTML = arrangeHead( '#you', __( 'Library', 'stubli' ) ) + '<main class="a-main" id="main"><div class="a-notice">' + esc( e.message ) + '</div></main>'; } );
	}
	function libBook( id ) { return lib.books.filter( function ( b ) { return b.id === id; } )[ 0 ]; }
	function libCover( b, cls ) {
		return b.cover ? '<img class="' + ( cls || 'a-lib-cover' ) + '" src="' + esc( b.cover ) + '" alt="">' : '<span class="' + ( cls || 'a-lib-cover' ) + ' a-lib-nocover" aria-hidden="true">' + ( b.kind && b.kind !== 'book' ? libKind( b.kind )[ 5 ] : esc( chars( b.title, 1 ) ) ) + '</span>';
	}
	function libSaveSettings( change, msg, then ) {
		return send( 'POST', 'library/settings', change ).then( function ( s ) { lib.settings = s; B.library = !! s.on; lib.msg = msg || ''; if ( then ) { then(); } }, function ( e ) { lib.msg = e.message; viewLibrary(); } );
	}
	function libReading( list ) { return list.filter( function ( b ) { return !! b.reading; } ); }
	// A row of chips, one per kind there is, shown only when there's more than one kind.
	function libChips( list, current, attr ) {
		var kinds = libKinds().filter( function ( k ) { return list.some( function ( b ) { return ( b.kind || 'book' ) === k[ 0 ]; } ); } );
		if ( kinds.length < 2 ) { return ''; }
		return '<div class="a-chips a-lib-chips" role="group" aria-label="' + esc( __( 'Show', 'stubli' ) ) + '"><button type="button" class="a-chip" aria-pressed="' + ( current === 'all' ) + '" data-' + attr + '="all">' + __( 'All', 'stubli' ) + '</button>' +
			kinds.map( function ( k ) { var on = current === k[ 0 ]; return '<button type="button" class="a-chip a-lib-chip' + ( on ? ' is-on' : '' ) + '" aria-pressed="' + on + '" data-' + attr + '="' + k[ 0 ] + '"' + ( on ? '' : ' aria-label="' + esc( k[ 3 ] ) + '" title="' + esc( k[ 3 ] ) + '"' ) + '><span class="a-lib-chip-i" aria-hidden="true">' + k[ 5 ] + '</span>' + ( on ? '<span>' + esc( k[ 3 ] ) + '</span>' : '' ) + '</button>'; } ).join( '' ) + '</div>';
	}
	function libAudience( friends ) {
		return '<h2 class="a-label" id="a-lib-aud">' + __( 'Who can see it', 'stubli' ) + '</h2><div class="a-chips" role="radiogroup" aria-labelledby="a-lib-aud">' +
			'<button type="button" class="a-chip" role="radio" aria-checked="' + ! friends + '" data-lib-aud="everyone">' + ( ! friends ? icon( 'check', 16 ) : '' ) + __( 'Everyone', 'stubli' ) + '</button>' +
			'<button type="button" class="a-chip" role="radio" aria-checked="' + !! friends + '" data-lib-aud="friends">' + ( friends ? icon( 'check', 16 ) : '' ) + __( 'Friends only', 'stubli' ) + '</button></div>' +
			'<p class="a-help">' + ( friends ? __( 'Not on your page. The people you tick as Friend see it in their own Stubli app.', 'stubli' ) : __( 'On the Library tab of your page.', 'stubli' ) ) + '</p>';
	}
	function libBindAudience( get, set ) {
		$$( '[data-lib-aud]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { if ( ( b.dataset.libAud === 'friends' ) !== get() ) { set( b.dataset.libAud === 'friends' ); } } ); } );
	}
	function libTile( b, href, badge ) {
		return '<li><a href="' + href + '">' + libCover( b ) + ( badge ? '<span class="a-lib-badge' + ( badge[ 1 ] ? ' ' + badge[ 1 ] : '' ) + '">' + esc( badge[ 0 ] ) + '</span>' : '' ) + '<span class="a-lib-t">' + esc( b.title ) + '</span>' + ( b.author ? '<span class="muted">' + esc( b.author ) + '</span>' : '' ) + '</a></li>';
	}
	function libBorrowedCard() {
		var mine = lib.news.borrowed.filter( function ( e ) { return e.state === 'borrowed' || e.state === 'returning' || e.state === 'asked'; } );
		if ( ! mine.length ) { return ''; }
		var day = function ( d ) { return d ? new Date( d + 'T12:00:00' ).toLocaleDateString( undefined, { day: 'numeric', month: 'short' } ) : ''; };
		return '<section class="a-card"><h2 class="a-caps">' + __( 'Borrowed', 'stubli' ) + '</h2><ul class="a-lib-out">' + mine.map( function ( e ) {
			var who = libFirst( e.name ) || hostOf( e.site ), line, act = '';
			if ( e.state === 'asked' && e.kind === 'skill' ) { line = _f( __( 'You asked %s for help. Waiting for an answer.', 'stubli' ), who ); }
			else if ( e.state === 'asked' ) { line = _f( __( 'You asked %s. Waiting for an answer.', 'stubli' ), who ); }
			else if ( e.state === 'returning' ) { line = _f( __( 'You said you\'ve given it back. Waiting for %s to confirm.', 'stubli' ), who ); }
			else { line = _f( __( 'From %s', 'stubli' ), who ) + ( e.since ? ' · ' + _f( __( 'since %s', 'stubli' ), day( e.since ) ) : '' ); act = '<button type="button" class="a-btn quiet" data-lib-given="' + esc( e.key ) + '">' + __( 'I\'ve given it back', 'stubli' ) + '</button>'; }
			return '<li><div class="a-lib-book">' + libCover( e ) + '<div><strong>' + esc( e.title ) + '</strong><p class="muted">' + esc( line ) + '</p>' + act + '</div></div></li>';
		} ).join( '' ) + '</ul><p class="a-help">' + __( 'Only you see who lent it. Your page says "borrowed from a neighbour".', 'stubli' ) + '</p></section>';
	}
	function libBindBorrowed( again ) {
		$$( '[data-lib-given]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			b.disabled = true;
			send( 'POST', 'library/borrowed/' + b.dataset.libGiven, { action: 'given' } ).then( function ( e ) {
				lib.news.borrowed = lib.news.borrowed.map( function ( x ) { return x.key === e.key ? e : x; } ); lib.msg = _f( __( 'Thanks. %s will confirm it\'s back.', 'stubli' ), libFirst( e.name ) ); again();
			}, function ( err ) { b.disabled = false; lib.msg = err.message; again(); } );
		} ); } );
	}
	// What's new: requests to borrow your things, things given back, and answers to what you asked for (0.48.0).
	function libNewsHtml() {
		var n = lib.news, cards = [];
		var who = function ( name, site ) { return '<span class="a-lib-who"><span class="a-lib-av" aria-hidden="true">' + esc( chars( libFirst( name ) || hostOf( site ), 1 ) ) + '</span><strong>' + esc( unent( name ) || hostOf( site ) ) + '</strong></span>'; };
		n.incoming.forEach( function ( r ) {
			if ( r.state === 'open' && r.kind === 'skill' ) {
				// A skill (0.64.0): nothing to lend. Write to them agrees a time by letter; Not now says no, no reason needed.
				cards.push( '<li class="a-lib-req">' + libCover( r ) + '<div>' + who( r.name, r.site ) + ' ' + __( 'would like help with', 'stubli' ) + '<p><strong>' + esc( r.title ) + '</strong></p>' + ( r.note ? '<p class="a-wn-quote">' + esc( r.note ) + '</p>' : '' ) +
					'<div class="a-actions"><button type="button" class="a-btn" data-lib-act="help" data-lib-id="' + esc( r.id ) + '" data-lib-site="' + esc( r.site ) + '">' + esc( _f( __( 'Write to %s', 'stubli' ), libFirst( r.name ) ) ) + '</button><button type="button" class="a-btn quiet" data-lib-act="decline" data-lib-id="' + esc( r.id ) + '">' + __( 'Not now', 'stubli' ) + '</button></div>' +
					'<p class="a-help">' + esc( _f( __( '%s hears you\'re happy to help, and you agree a time in Letters.', 'stubli' ), libFirst( r.name ) ) ) + '</p></div></li>' );
			} else if ( r.state === 'open' ) {
				cards.push( '<li class="a-lib-req">' + libCover( r ) + '<div>' + who( r.name, r.site ) + ' ' + __( 'asks to borrow', 'stubli' ) + '<p><strong>' + esc( r.title ) + '</strong></p>' + ( r.note ? '<p class="a-wn-quote">' + esc( r.note ) + '</p>' : '' ) +
					'<div class="a-actions"><button type="button" class="a-btn" data-lib-act="lend" data-lib-id="' + esc( r.id ) + '">' + __( 'Lend it', 'stubli' ) + '</button><button type="button" class="a-btn quiet" data-lib-act="decline" data-lib-id="' + esc( r.id ) + '">' + __( 'Not now', 'stubli' ) + '</button></div>' +
					'<p class="a-help">' + esc( _f( __( 'Lend it marks it "With %s" and sends your hand-over line.', 'stubli' ), libFirst( r.name ) ) ) + '</p></div></li>' );
			} else if ( r.returning ) {
				cards.push( '<li class="a-lib-req">' + libCover( r ) + '<div>' + who( r.name, r.site ) + ' ' + __( 'says they\'ve given it back', 'stubli' ) + '<p><strong>' + esc( r.title ) + '</strong></p>' +
					'<div class="a-actions"><button type="button" class="a-btn" data-lib-act="back" data-lib-id="' + esc( r.id ) + '">' + __( 'Yes, it\'s back', 'stubli' ) + '</button><button type="button" class="a-btn quiet" data-lib-act="notyet" data-lib-id="' + esc( r.id ) + '">' + __( 'Not yet', 'stubli' ) + '</button></div></div></li>' );
			}
		} );
		n.borrowed.forEach( function ( e ) {
			if ( e.seen ) { return; }
			if ( e.state === 'helped' ) {
				cards.push( '<li class="a-lib-req">' + libCover( e ) + '<div>' + who( e.name, e.site ) + ' ' + __( 'is happy to help with', 'stubli' ) + '<p><strong>' + esc( e.title ) + '</strong></p>' +
					'<div class="a-actions"><a class="a-btn quiet" href="#letters/' + encodeURIComponent( e.site ) + '">' + esc( _f( __( 'Write to %s', 'stubli' ), libFirst( e.name ) ) ) + '</a><button type="button" class="a-text-btn" data-lib-ok="' + esc( e.key ) + '">' + __( 'OK', 'stubli' ) + '</button></div>' +
					'<p class="a-help">' + esc( _f( __( '%s will write to you to agree a time.', 'stubli' ), libFirst( e.name ) ) ) + '</p></div></li>' );
			} else if ( e.state === 'declined' && e.kind === 'skill' ) {
				cards.push( '<li class="a-lib-req is-quiet">' + libCover( e ) + '<div>' + who( e.name, e.site ) + ' ' + __( 'can\'t help with it right now', 'stubli' ) + '<p><strong>' + esc( e.title ) + '</strong></p><p class="a-help">' + __( 'No reason needed. You can ask again another time.', 'stubli' ) + '</p>' +
					'<button type="button" class="a-text-btn" data-lib-ok="' + esc( e.key ) + '">' + __( 'OK', 'stubli' ) + '</button></div></li>' );
			} else if ( e.state === 'borrowed' ) {
				cards.push( '<li class="a-lib-req">' + libCover( e ) + '<div>' + who( e.name, e.site ) + ' ' + __( 'said yes', 'stubli' ) + '<p><strong>' + esc( e.title ) + '</strong></p>' + ( e.handover ? '<p class="a-wn-quote">' + esc( e.handover ) + '</p>' : '' ) +
					'<div class="a-actions"><a class="a-btn quiet" href="#letters/' + encodeURIComponent( e.site ) + '">' + esc( _f( __( 'Write to %s', 'stubli' ), libFirst( e.name ) ) ) + '</a></div><p class="a-help">' + __( 'It\'s in your Library now, under Borrowed.', 'stubli' ) + '</p></div></li>' );
			} else if ( e.state === 'declined' ) {
				cards.push( '<li class="a-lib-req is-quiet">' + libCover( e ) + '<div>' + who( e.name, e.site ) + ' ' + __( 'can\'t lend it right now', 'stubli' ) + '<p><strong>' + esc( e.title ) + '</strong></p><p class="a-help">' + __( 'No reason needed. You can ask again another time.', 'stubli' ) + '</p>' +
					'<button type="button" class="a-text-btn" data-lib-ok="' + esc( e.key ) + '">' + __( 'OK', 'stubli' ) + '</button></div></li>' );
			}
		} );
		return cards.length ? '<h2 class="a-label">' + __( 'Library', 'stubli' ) + '</h2><ul class="a-lib-news">' + cards.join( '' ) + '</ul>' : '';
	}
	function libBindNews() {
		var again = function () { if ( location.hash === '#whatsnew' ) { renderWhatsNew(); } };
		$$( '[data-lib-act]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			$$( '[data-lib-id="' + b.dataset.libId + '"]' ).forEach( function ( x ) { x.disabled = true; } );
			send( 'POST', 'library/asks/' + b.dataset.libId, { action: b.dataset.libAct } ).then( function ( r ) {
				lib.news.incoming = lib.news.incoming.filter( function ( x ) { return x.id !== r.id; } ); lib.loaded = false;
				if ( b.dataset.libAct === 'help' && b.dataset.libSite ) { location.hash = '#letters/' + encodeURIComponent( b.dataset.libSite ); return; }
				again();
			}, function ( err ) { $$( '[data-lib-id="' + b.dataset.libId + '"]' ).forEach( function ( x ) { x.disabled = false; } ); b.insertAdjacentHTML( 'afterend', '<p class="a-help" role="alert">' + esc( err.message ) + '</p>' ); } );
		} ); } );
		$$( '[data-lib-ok]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			send( 'POST', 'library/borrowed/' + b.dataset.libOk, {} ).then( function () { lib.news.borrowed = lib.news.borrowed.filter( function ( x ) { return x.key !== b.dataset.libOk; } ); again(); } );
		} ); } );
		// A yes has been seen once it's on screen; it stays in your Library under Borrowed.
		lib.news.borrowed.forEach( function ( e ) { if ( ! e.seen && e.state === 'borrowed' ) { e.seen = true; send( 'POST', 'library/borrowed/' + e.key, {} ).catch( function () {} ); } } );
	}
	/* ── Library order: like posts in a collection. Newest first with up to three pinned, or by hand. ── */
	var lo = { sel: 0, msg: '' };
	function loShelf() { return lib.books.filter( function ( b ) { return ! b.just; } ); }
	function loTile( b, attr, extra, label ) {
		return '<li data-id="' + b.id + '"><button type="button" class="a-pin-tile a-lib-ot' + ( extra || '' ) + '" ' + attr + '="' + b.id + '" aria-label="' + esc( label ) + '">' + libCover( b ) + '<span class="a-lib-ot-t">' + esc( b.title ) + '</span>';
	}
	function libOrderName( s ) {
		var sort = s.sort || ( s.hand ? 'hand' : 'az' ), pinned = s.pins && s.pins.length;
		if ( sort === 'hand' ) { return __( 'Your own order', 'stubli' ); }
		if ( sort === 'new' ) { return pinned ? __( 'Pinned, then newest', 'stubli' ) : __( 'Newest first', 'stubli' ); }
		return pinned ? __( 'Pinned, then A to Z', 'stubli' ) : __( 'A to Z', 'stubli' );
	}
	function viewLibraryOrder() {
		if ( ! lib.loaded ) { libLoad( function () { if ( location.hash === '#library/order' ) { viewLibraryOrder(); } } ); return; }
		var s = lib.settings, sort = s.sort || ( s.hand ? 'hand' : 'az' ), shelf = loShelf(), hand = sort === 'hand', pins = s.pins || [], max = 3, n = shelf.length, at = -1;
		shelf.forEach( function ( b, i ) { if ( b.id === lo.sel ) { at = i; } } );
		var tools = ! hand || at < 0 ? '' : '<div class="a-hand-tools" role="group" aria-label="' + esc( _f( __( 'Move %s', 'stubli' ), shelf[ at ].title ) ) + '">' +
			[ [ 'first', __( 'To the start', 'stubli' ), at === 0 ], [ 'up', __( 'Earlier', 'stubli' ), at === 0 ], [ 'down', __( 'Later', 'stubli' ), at === n - 1 ], [ 'last', __( 'To the end', 'stubli' ), at === n - 1 ] ].map( function ( t ) { return '<button type="button" class="a-btn quiet" data-lo-mv="' + t[ 0 ] + '"' + ( t[ 2 ] ? ' disabled' : '' ) + '>' + esc( t[ 1 ] ) + '</button>'; } ).join( '' ) +
			'<button type="button" class="a-text-btn" data-lo-done>' + __( 'Done', 'stubli' ) + '</button></div>';
		root.innerHTML = arrangeHead( '#library', __( 'Order', 'stubli' ) ) + '<main class="a-main" id="main">' +
			'<div class="a-chips" role="radiogroup" aria-label="' + esc( __( 'Order', 'stubli' ) ) + '">' + [ [ 'az', __( 'A to Z', 'stubli' ) ], [ 'new', __( 'Newest first', 'stubli' ) ], [ 'hand', __( 'By hand', 'stubli' ) ] ].map( function ( o ) { var on = sort === o[ 0 ]; return '<button type="button" class="a-chip" role="radio" aria-checked="' + on + '" data-lo-ord="' + o[ 0 ] + '">' + ( on ? icon( 'check', 16 ) : '' ) + esc( o[ 1 ] ) + '</button>'; } ).join( '' ) + '</div>' +
			( hand ?
				'<p class="muted" style="margin:4px 0 12px">' + __( 'Hold a tile and drag it to its new place. Or tap a tile, then move it with the buttons. Your page shows this order; new things appear first.', 'stubli' ) + '</p>' + tools +
				'<ul class="a-pins a-hand a-lib-order" role="list" data-lo-hand>' + shelf.map( function ( b ) { return loTile( b, 'data-lo-pick', b.id === lo.sel ? ' is-sel' : '', b.title ) + '</button></li>'; } ).join( '' ) + '</ul>'
			:
				'<h2 class="a-label">' + __( 'Pin to the top', 'stubli' ) + '</h2>' +
				'<p class="muted" style="margin:4px 0 12px">' + _f( sort === 'az' ? __( 'Tap up to %s things to pin them to the top of your Library, in the order you tap them. Tap again to unpin. Everything else stays A to Z, by title.', 'stubli' ) : __( 'Tap up to %s things to pin them to the top of your Library, in the order you tap them. Tap again to unpin. Everything else stays newest first.', 'stubli' ), max ) + '</p>' +
				'<ul class="a-pins a-lib-order" role="list">' + shelf.map( function ( b ) {
					var p = pins.indexOf( b.id );
					return loTile( b, 'data-lo-pin', p > -1 ? ' is-pinned' : '', b.title + ( p > -1 ? ', ' + _f( __( 'pinned %s', 'stubli' ), p + 1 ) : '' ) ) + ( p > -1 ? '<span class="a-pin-n" aria-hidden="true">' + icon( 'pin', 12 ) + ( p + 1 ) + '</span>' : '' ) + '</button></li>';
				} ).join( '' ) + '</ul>' ) +
			'<p class="a-help" aria-live="polite" data-lo-msg>' + esc( lo.msg ) + '</p></main>';
		var say = function ( t ) { lo.msg = t; var m = $( '[data-lo-msg]' ); if ( m ) { m.textContent = t; } };
		var save = function ( change, ok ) {
			say( __( 'Saving…', 'stubli' ) );
			return send( 'POST', 'library/settings', change ).then( function ( r ) { lib.settings = r; return send( 'GET', 'library' ); } ).then( function ( r ) { lib.books = r.books || []; lo.msg = ok; if ( location.hash === '#library/order' ) { viewLibraryOrder(); } }, function ( e ) { say( e.message ); } );
		};
		$$( '[data-lo-ord]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var to = b.dataset.loOrd; if ( to === sort ) { return; }
			lo.sel = 0;
			save( { sort: to }, to === 'hand' ? __( 'Now drag the tiles into the order you like. New things appear first.', 'stubli' ) : ( to === 'az' ? __( 'Saved. Your Library is A to Z by title, with your pins on top.', 'stubli' ) : __( 'Saved. Your Library is newest first, with your pins on top.', 'stubli' ) ) ).then( function () { var f = $( '[data-lo-ord="' + to + '"]' ); if ( f ) { f.focus(); } } );
		} ); } );
		$$( '[data-lo-pin]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var id = +b.dataset.loPin, i = pins.indexOf( id ), next = pins.slice();
			if ( i > -1 ) { next.splice( i, 1 ); } else if ( next.length >= max ) { say( _f( __( 'That\'s %s pinned already. Tap one to unpin it first.', 'stubli' ), max ) ); return; } else { next.push( id ); }
			lib.settings.pins = next;
			save( { pins: next }, next.length ? __( 'Saved. Pinned things lead your Library on your page.', 'stubli' ) : __( 'Saved. Nothing pinned now.', 'stubli' ) ).then( function () { var f = $( '[data-lo-pin="' + id + '"]' ); if ( f ) { f.focus(); } } );
		} ); } );
		if ( ! hand ) { return; }
		var ul = $( '[data-lo-hand]' ), ids = function () { return Array.prototype.map.call( ul.children, function ( x ) { return +x.dataset.id; } ); };
		var put = function ( list ) {
			var by = {}; lib.books.forEach( function ( b ) { by[ b.id ] = b; } );
			lib.books = list.map( function ( id ) { return by[ id ]; } ).concat( lib.books.filter( function ( b ) { return list.indexOf( b.id ) < 0; } ) );
			save( { order: list }, __( 'Saved. Your page shows this order.', 'stubli' ) );
			viewLibraryOrder();
		};
		$$( '[data-lo-pick]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { if ( b.dataset.dragged ) { delete b.dataset.dragged; return; } var id = +b.dataset.loPick; lo.sel = lo.sel === id ? 0 : id; viewLibraryOrder(); var f = $( '[data-lo-pick="' + id + '"]' ); if ( f ) { f.focus(); } } ); } );
		var dn = $( '[data-lo-done]' ); if ( dn ) { dn.addEventListener( 'click', function () { var id = lo.sel; lo.sel = 0; viewLibraryOrder(); var f = $( '[data-lo-pick="' + id + '"]' ); if ( f ) { f.focus(); } } ); }
		$$( '[data-lo-mv]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var list = ids(), i = list.indexOf( lo.sel ), to = { first: 0, up: i - 1, down: i + 1, last: list.length - 1 }[ b.dataset.loMv ];
			if ( i < 0 || to < 0 || to >= list.length || to === i ) { return; }
			list.splice( i, 1 ); list.splice( to, 0, lo.sel ); put( list );
			var f = $( '[data-lo-mv="' + b.dataset.loMv + '"]:not([disabled])' ) || $( '[data-lo-pick="' + lo.sel + '"]' ); if ( f ) { f.focus(); }
		} ); } );
		// Hold, then drag: a quick swipe still scrolls the page.
		Array.prototype.forEach.call( ul.children, function ( li ) {
			var btn = li.firstChild, timer = null, x0 = 0, y0 = 0, dragging = false, before0 = ids().join( ',' );
			var noScroll = function ( e ) { if ( dragging ) { e.preventDefault(); } };
			var move = function ( ev ) {
				if ( ! dragging ) { if ( Math.abs( ev.clientX - x0 ) > 8 || Math.abs( ev.clientY - y0 ) > 8 ) { clearTimeout( timer ); } return; }
				ev.preventDefault();
				if ( ev.clientY < 70 ) { window.scrollBy( 0, -12 ); } else if ( ev.clientY > window.innerHeight - 90 ) { window.scrollBy( 0, 12 ); }
				var sibs = Array.prototype.filter.call( ul.children, function ( x ) { return x !== li; } ), before = null;
				for ( var k = 0; k < sibs.length; k++ ) { var r = sibs[ k ].getBoundingClientRect(); if ( ev.clientY < r.top || ( ev.clientY <= r.bottom && ev.clientX < r.left + r.width / 2 ) ) { before = sibs[ k ]; break; } }
				if ( li.nextSibling !== before ) { ul.insertBefore( li, before ); }
			};
			var up = function () {
				clearTimeout( timer );
				document.removeEventListener( 'pointermove', move ); document.removeEventListener( 'pointerup', up ); document.removeEventListener( 'pointercancel', up ); document.removeEventListener( 'touchmove', noScroll );
				if ( ! dragging ) { return; }
				dragging = false; li.classList.remove( 'is-drag' ); btn.dataset.dragged = '1'; setTimeout( function () { delete btn.dataset.dragged; }, 400 );
				if ( ids().join( ',' ) !== before0 ) { put( ids() ); }
			};
			btn.addEventListener( 'contextmenu', function ( e ) { e.preventDefault(); } );
			btn.addEventListener( 'pointerdown', function ( e ) {
				if ( e.button > 0 ) { return; }
				x0 = e.clientX; y0 = e.clientY;
				timer = setTimeout( function () { dragging = true; li.classList.add( 'is-drag' ); if ( navigator.vibrate ) { try { navigator.vibrate( 10 ); } catch ( er ) {} } }, e.pointerType === 'mouse' ? 120 : 280 );
				document.addEventListener( 'pointermove', move ); document.addEventListener( 'pointerup', up ); document.addEventListener( 'pointercancel', up );
				document.addEventListener( 'touchmove', noScroll, { passive: false } );
			} );
		} );
	}
	function viewLibrary() {
		if ( ! lib.loaded ) { libLoad( function () { if ( location.hash === '#library' ) { viewLibrary(); } } ); return; }
		if ( ! lib.newsLoaded ) { var kept = lib.msg; lib.newsLoaded = true; libNews().then( function () { if ( location.hash === '#library' ) { lib.msg = lib.msg || kept; viewLibrary(); } } ); } // Keep a just-shown note (Added …) when What's new redraws the screen.
		var s = lib.settings, body;
		if ( ! s.on ) {
			body = '<section class="a-card"><h2>' + __( 'Lend your things?', 'stubli' ) + '</h2><p>' + __( 'Add a Library tab to your page: the books, games and tools you\'re happy to lend, so people nearby can see them. Visitors see when something is on loan, never who has it.', 'stubli' ) + '</p>' +
				'<div class="a-actions"><button type="button" class="a-btn" data-lib-on>' + __( 'Add a Library', 'stubli' ) + '</button><a class="a-btn quiet" href="#you">' + __( 'Not now', 'stubli' ) + '</a></div></section>';
		} else {
			var shelf = lib.books.filter( function ( b ) { return ! b.just; } ), reading = libReading( lib.books );
			var out = shelf.filter( function ( b ) { return b.onLoan; } ).length, fr = shelf.filter( function ( b ) { return b.friends; } ).length;
			if ( lib.kind !== 'all' && ! shelf.some( function ( b ) { return ( b.kind || 'book' ) === lib.kind; } ) ) { lib.kind = 'all'; }
			var shown = shelf.filter( function ( b ) { return lib.kind === 'all' || ( b.kind || 'book' ) === lib.kind; } );
			body = ( lib.msg ? '<div class="a-notice calm" role="status">' + esc( lib.msg ) + '</div>' : '' ) +
				( reading.length ? '<section class="a-card"><h2 class="a-caps">' + __( 'Now reading', 'stubli' ) + '</h2><ul class="a-lib-grid a-lib-reading">' + reading.map( function ( b ) { return libTile( b, '#library/' + b.id, b.friends ? [ __( 'Friends only', 'stubli' ), 'is-friends' ] : null ); } ).join( '' ) + '</ul>' +
					'<p class="a-help">' + _f( __( 'At the top of your Library. Up to %s books.', 'stubli' ), LIB_READING ) + '</p></section>' : '' ) +
				'<section class="a-card"><p class="a-lib-where">' + ( s.area || s.handover ? esc( [ s.area, s.handover ].filter( Boolean ).join( ' · ' ) ) : '<span class="muted">' + __( 'Add a rough area, like your town or district, so neighbours know you\'re near.', 'stubli' ) + '</span>' ) + ' <a href="#library/where">' + __( 'Change', 'stubli' ) + '</a></p>' +
				'<div class="a-actions"><a class="a-btn" href="#library/add">' + icon( 'plus', 18 ) + __( 'Add something', 'stubli' ) + '</a></div>' +
				( shelf.length ? '<p class="muted">' + ( shelf.length === 1 ? __( '1 thing', 'stubli' ) : _f( __( '%s things', 'stubli' ), shelf.length ) ) + ( out ? ' · ' + _f( __( '%s on loan', 'stubli' ), out ) : '' ) + ( fr ? ' · ' + ( fr === 1 ? __( '1 for friends only', 'stubli' ) : _f( __( '%s for friends only', 'stubli' ), fr ) ) : '' ) + ( shelf.length > 1 ? ' · <a href="#library/order">' + libOrderName( s ) + ' – ' + __( 'Change', 'stubli' ) + '</a>' : '' ) + '</p>' +
					libChips( shelf, lib.kind, 'lib-kind' ) +
					'<ul class="a-lib-grid">' + shown.map( function ( b ) {
						var badge = b.loan ? [ _f( __( 'With %s', 'stubli' ), b.loan.name ), '' ] : ( b.reading ? [ __( 'Now reading', 'stubli' ), 'is-light' ] : ( b.friends ? [ __( 'Friends only', 'stubli' ), 'is-friends' ] : null ) );
						return libTile( b, '#library/' + b.id, badge );
					} ).join( '' ) + '</ul><p class="a-help">' + __( 'Only you see who has something. Visitors see "On loan".', 'stubli' ) + '</p>' : '<p class="muted">' + __( 'Nothing on the shelf yet. Add a book, a game, a tool or something else to start.', 'stubli' ) + '</p>' ) +
				'</section>';
		}
		root.innerHTML = arrangeHead( '#you', __( 'Library', 'stubli' ) ) + '<main class="a-main" id="main">' + libFindForm( '' ) + libBorrowedCard() + body + '</main>';
		lib.msg = '';
		libBindFindForm();
		libBindBorrowed( viewLibrary );
		var on = $( '[data-lib-on]' ); if ( on ) { on.addEventListener( 'click', function () { on.disabled = true; libSaveSettings( { on: true }, __( 'Your Library is on. Add the first thing you\'d lend.', 'stubli' ), function () { location.hash = '#library/where'; } ); } ); }
		$$( '[data-lib-kind]' ).forEach( function ( c ) { c.addEventListener( 'click', function () { lib.kind = c.dataset.libKind; viewLibrary(); } ); } );
	}
	function viewLibraryWhere() {
		if ( ! lib.loaded ) { libLoad( function () { if ( location.hash === '#library/where' ) { viewLibraryWhere(); } } ); return; }
		var s = lib.settings;
		root.innerHTML = arrangeHead( '#library', __( 'Where and how', 'stubli' ) ) + '<main class="a-main" id="main"><section class="a-card">' +
			'<label class="a-label" for="a-lib-area">' + __( 'Where you are, roughly (optional)', 'stubli' ) + '</label><input id="a-lib-area" class="a-field" maxlength="80" placeholder="' + esc( __( 'e.g. Zurich, Kreis 4', 'stubli' ) ) + '" value="' + esc( s.area ) + '">' +
			'<p class="a-help">' + __( 'Never your address. It shows at the top of your Library.', 'stubli' ) + '</p>' +
			'<label class="a-label" for="a-lib-hand">' + __( 'Handing over (optional)', 'stubli' ) + '</label><input id="a-lib-hand" class="a-field" maxlength="140" placeholder="' + esc( __( 'e.g. Pick up near the station, or I\'ll bring it', 'stubli' ) ) + '" value="' + esc( s.handover ) + '">' +
			'<div class="a-actions"><button type="button" class="a-btn" data-lib-where-save>' + __( 'Save', 'stubli' ) + '</button><a class="a-btn quiet" href="#library">' + __( 'Cancel', 'stubli' ) + '</a></div></section>' +
			'<section class="a-card"><h2>' + __( 'Your Library tab', 'stubli' ) + '</h2><p class="muted">' + __( 'Taking the tab off your page keeps everything here, ready if you add it again.', 'stubli' ) + '</p><button type="button" class="a-btn quiet" data-lib-off>' + __( 'Take the Library off my page', 'stubli' ) + '</button></section></main>';
		$( '[data-lib-where-save]' ).addEventListener( 'click', function ( e ) {
			e.target.disabled = true;
			libSaveSettings( { area: $( '#a-lib-area' ).value.trim(), handover: $( '#a-lib-hand' ).value.trim() }, __( 'Saved.', 'stubli' ), function () { location.hash = '#library'; } );
		} );
		$( '[data-lib-off]' ).addEventListener( 'click', function ( e ) {
			e.target.disabled = true;
			libSaveSettings( { on: false }, '', function () { location.hash = '#you'; } );
		} );
	}
	// Add something: pick a kind first.
	function viewLibraryKinds() {
		libStopScan();
		root.innerHTML = arrangeHead( '#library', __( 'Add something', 'stubli' ) ) + '<main class="a-main" id="main"><ul class="a-lib-kinds">' +
			libKinds().filter( function ( k ) { return k[ 0 ] !== 'skill'; } ).map( function ( k ) { return '<li><a href="' + ( k[ 0 ] === 'book' ? '#library/add/book' : '#library/new/' + k[ 0 ] ) + '"><span class="a-lib-kind-i" aria-hidden="true">' + k[ 5 ] + '</span><span><strong>' + esc( k[ 1 ] ) + '</strong><small class="muted">' + esc( k[ 2 ] ) + '</small></span></a></li>'; } ).join( '' ) +
			'</ul><p class="a-help">' + __( 'Things can be lent and marked On loan. Anything can be for friends only.', 'stubli' ) + '</p><p class="a-help">' + _f( esc( __( 'Something you can help with? Add it to %s.', 'stubli' ) ), '<a href="#about">' + __( 'your profile', 'stubli' ) + '</a>' ) + '</p></main>';
	}
	// Adding a book: scan the barcode, type its ISBN, or type it all in.
	function viewLibraryAdd() {
		libStopScan();
		root.innerHTML = arrangeHead( '#library/add', __( 'Add a book', 'stubli' ) ) + '<main class="a-main" id="main">' +
			( lib.msg ? '<div class="a-notice" role="status">' + esc( lib.msg ) + '</div>' : '' ) +
			'<section class="a-card"><div class="a-actions a-actions-col"><a class="a-btn" href="#library/scan">' + icon( 'camera', 18 ) + __( 'Scan the barcode', 'stubli' ) + '</a></div>' +
			'<label class="a-label" for="a-lib-isbn">' + __( 'Or type the number under the barcode (ISBN)', 'stubli' ) + '</label><div class="a-lib-row"><input id="a-lib-isbn" class="a-field" inputmode="numeric" maxlength="17" placeholder="978…"><button type="button" class="a-btn quiet" data-lib-find>' + __( 'Find', 'stubli' ) + '</button></div>' +
			'<p class="a-help">' + __( 'Your Stubli looks the book up on Open Library, a free book catalogue, using only this number.', 'stubli' ) + '</p>' +
			'<p><a href="#library/new">' + __( 'No barcode? Type it in yourself', 'stubli' ) + '</a></p></section></main>';
		lib.msg = '';
		var find = function () { libFind( $( '#a-lib-isbn' ).value ); };
		$( '[data-lib-find]' ).addEventListener( 'click', find );
		$( '#a-lib-isbn' ).addEventListener( 'keydown', function ( e ) { if ( e.key === 'Enter' ) { find(); } } );
	}
	function libFind( isbn ) {
		var digits = String( isbn ).replace( /[^0-9Xx]/g, '' );
		if ( digits.length !== 10 && digits.length !== 13 ) { lib.msg = __( 'An ISBN has 13 digits (or 10 on older books).', 'stubli' ); viewLibraryAdd(); return; }
		root.querySelector( '.a-main' ).insertAdjacentHTML( 'afterbegin', '<p class="a-help" role="status">' + __( 'Looking it up…', 'stubli' ) + '</p>' );
		send( 'GET', 'library/isbn/' + digits ).then( function ( r ) {
			lib.found = { isbn: r.isbn, title: r.title, author: r.author, year: r.year, coverUrl: r.coverUrl, note: '' };
			location.hash = '#library/new';
		}, function ( e ) {
			lib.found = { isbn: digits, title: '', author: '', year: '', coverUrl: '', note: '' };
			lib.msg = e.message; location.hash = '#library/new';
		} );
	}
	// The camera: frames go to the phone's own barcode reader where there is one, or to Stubli's (isbn-scan.min.js).
	function libStopScan() {
		if ( lib.scanning ) { clearInterval( lib.scanning.timer ); lib.scanning.stream.getTracks().forEach( function ( t ) { t.stop(); } ); lib.scanning = null; }
	}
	function libLoadScanner() {
		return new Promise( function ( ok, no ) {
			if ( window.stubliScanISBN ) { ok(); return; }
			var s = document.createElement( 'script' ); s.src = B.scanner; s.onload = ok; s.onerror = no; document.head.appendChild( s );
		} );
	}
	function viewLibraryScan() {
		libStopScan();
		root.innerHTML = arrangeHead( '#library/add/book', __( 'Scan the barcode', 'stubli' ) ) + '<main class="a-main" id="main"><section class="a-card">' +
			'<p class="muted">' + __( 'Hold the barcode on the back of the book inside the frame.', 'stubli' ) + '</p>' +
			'<div class="a-lib-cam"><video playsinline muted autoplay data-lib-video></video><span class="a-lib-frame" aria-hidden="true"></span></div>' +
			'<p class="a-help" role="status" data-lib-scan-msg>' + __( 'Starting the camera…', 'stubli' ) + '</p>' +
			'<p><a href="#library/add/book">' + __( 'Type the number instead', 'stubli' ) + '</a></p></section></main>';
		var msg = $( '[data-lib-scan-msg]' ), video = $( '[data-lib-video]' );
		if ( ! navigator.mediaDevices || ! navigator.mediaDevices.getUserMedia ) { msg.textContent = __( 'This browser can\'t use the camera here. Type the number instead.', 'stubli' ); return; }
		Promise.all( [ navigator.mediaDevices.getUserMedia( { video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false } ), libLoadScanner().catch( function () {} ) ] ).then( function ( res ) {
			var stream = res[ 0 ]; video.srcObject = stream;
			var canvas = document.createElement( 'canvas' ), ctx = canvas.getContext( '2d', { willReadFrequently: true } );
			var native = 'BarcodeDetector' in window ? new window.BarcodeDetector( { formats: [ 'ean_13' ] } ) : null, busy = false;
			msg.textContent = __( 'Looking for the barcode…', 'stubli' );
			var got = function ( code ) {
				if ( ! code || ! /^97[89]\d{10}$/.test( code ) ) { return; }
				libStopScan(); if ( navigator.vibrate ) { navigator.vibrate( 60 ); }
				msg.textContent = _f( __( 'Found %s. Looking it up…', 'stubli' ), code ); libFind( code );
			};
			lib.scanning = { stream: stream, timer: setInterval( function () {
				if ( busy || video.readyState < 2 || location.hash !== '#library/scan' ) { if ( location.hash !== '#library/scan' ) { libStopScan(); } return; }
				busy = true;
				// The middle band of the picture, where the frame is.
				var w = video.videoWidth, h = video.videoHeight, bh = Math.round( h * 0.45 );
				canvas.width = w; canvas.height = bh; ctx.drawImage( video, 0, Math.round( ( h - bh ) / 2 ), w, bh, 0, 0, w, bh );
				if ( native ) {
					native.detect( canvas ).then( function ( r ) { busy = false; if ( r[ 0 ] ) { got( r[ 0 ].rawValue ); } }, function () { busy = false; native = null; } );
				} else if ( window.stubliScanISBN ) {
					got( window.stubliScanISBN( ctx.getImageData( 0, 0, w, bh ).data, w, bh ) ); busy = false;
				} else { busy = false; }
			}, 250 ) };
		}, function () { msg.textContent = __( 'No camera, or the camera wasn\'t allowed. Type the number instead.', 'stubli' ); } );
	}
	// The form: a book after a scan or lookup (filled in) or by hand, a game, tool or other thing with a photo, or a change.
	function viewLibraryBookForm( id, kind ) {
		if ( ! lib.loaded ) { libLoad( function () { viewLibraryBookForm( id, kind ); } ); return; }
		var b = id ? libBook( id ) : ( kind && kind !== 'book' ? { kind: kind, title: '', author: '', year: '', note: '', coverUrl: '' } : ( lib.found || { isbn: '', title: '', author: '', year: '', coverUrl: '', note: '' } ) );
		if ( ! b ) { goReplace( '#library' ); return; }
		kind = b.kind || kind || 'book';
		var isBook = kind === 'book', k = libKind( kind );
		if ( ! lib.draft || lib.draft.key !== ( id || kind ) ) { lib.draft = { key: id || kind, friends: !! b.friends, just: false, photo: null, f: null }; }
		var d = lib.draft;
		if ( d.f ) { b = Object.assign( {}, b, d.f ); }
		var cover = d.photo ? d.photo.url : ( d.pick ? d.pick : ( id ? b.cover : b.coverUrl ) );
		var addLabel = { book: __( 'Add a book', 'stubli' ), game: __( 'Add a game', 'stubli' ), tool: __( 'Add a tool', 'stubli' ), electronics: __( 'Add electronics', 'stubli' ), other: __( 'Add something else', 'stubli' ) }[ kind ];
		root.innerHTML = arrangeHead( id ? '#library/' + id : ( isBook ? '#library/add/book' : '#library/add' ), id ? __( 'Change details', 'stubli' ) : addLabel ) + '<main class="a-main" id="main">' +
			( lib.msg ? '<div class="a-notice" role="status">' + esc( lib.msg ) + '</div>' : '' ) +
			'<section class="a-card">' +
			( isBook ? '' :
				'<div class="a-lib-photo">' + ( cover ? '<img src="' + esc( cover ) + '" alt="">' : '<span aria-hidden="true">' + k[ 5 ] + '</span>' ) + '</div>' +
				'<label class="a-btn quiet a-lib-photo-btn">' + icon( 'camera', 18 ) + ( cover ? __( 'Change the photo', 'stubli' ) : __( 'Take a photo or choose one', 'stubli' ) ) + '<input type="file" accept="image/*" class="sr" data-lib-photo></label>' +
				'<p class="a-help" data-lib-photo-msg>' + __( 'Tip: check what else is in the picture before you add it.', 'stubli' ) + '</p>' ) +
			'<label class="a-label" for="a-lb-title">' + ( isBook ? __( 'Title', 'stubli' ) : __( 'Name', 'stubli' ) ) + '</label><input id="a-lb-title" class="a-field" maxlength="200" value="' + esc( b.title ) + '"' + ( isBook ? '' : ' placeholder="' + esc( kind === 'tool' ? __( 'e.g. Cordless drill', 'stubli' ) : kind === 'electronics' ? __( 'e.g. A projector', 'stubli' ) : ( kind === 'game' ? __( 'e.g. a board game\'s name', 'stubli' ) : __( 'e.g. A two-person tent', 'stubli' ) ) ) + '"' ) + '>' +
			( isBook ? '<label class="a-label" for="a-lb-author">' + __( 'Author (optional)', 'stubli' ) + '</label><input id="a-lb-author" class="a-field" maxlength="200" value="' + esc( b.author ) + '">' +
				'<label class="a-label" for="a-lb-year">' + __( 'Year (optional)', 'stubli' ) + '</label><input id="a-lb-year" class="a-field" inputmode="numeric" maxlength="4" value="' + esc( b.year ) + '">' : '' ) +
			'<label class="a-label" for="a-lb-note">' + __( 'A note for borrowers (optional)', 'stubli' ) + '</label><textarea id="a-lb-note" class="a-field" maxlength="280" rows="3" placeholder="' + esc( isBook ? __( 'e.g. Lovely for a slow weekend', 'stubli' ) : ( kind === 'tool' ? __( 'e.g. Comes with two batteries', 'stubli' ) : kind === 'electronics' ? __( 'e.g. Charger and cables included', 'stubli' ) : ( kind === 'game' ? __( 'e.g. 2–5 players, ages 8 and up', 'stubli' ) : __( 'e.g. Fits in a backpack', 'stubli' ) ) ) ) + '">' + esc( b.note ) + '</textarea></section>' +
			( isBook ? '<section class="a-card"><h2 class="a-label">' + __( 'Cover', 'stubli' ) + '</h2>' + ( cover ? '<img class="a-lib-cover a-lib-cover-big" src="' + esc( cover ) + '" alt="">' + ( id || d.photo ? '' : '<p class="a-help">' + __( 'Cover from Open Library. Your Stubli keeps a copy, so visitors load it from your site.', 'stubli' ) + '</p>' ) : '' ) +
				'<label class="a-btn quiet a-lib-photo-btn">' + icon( 'camera', 18 ) + ( d.photo ? __( 'Change the photo', 'stubli' ) : ( cover ? __( 'Use my own photo of the cover', 'stubli' ) : __( 'Take a photo of the cover', 'stubli' ) ) ) + '<input type="file" accept="image/*" class="sr" data-lib-photo></label>' +
				'<p class="a-help" data-lib-photo-msg>' + ( cover ? '' : ( ! id && lib.found ? __( 'Open Library has no cover for this one. A photo of the front works well.', 'stubli' ) : __( 'Optional. A photo of the front works well.', 'stubli' ) ) ) + '</p>' +
				'<button type="button" class="a-btn quiet" data-lib-covers>' + icon( 'shelf', 18 ) + __( 'Pick a cover from Open Library', 'stubli' ) + '</button>' +
				( d.covers ? ( d.covers.length ? '<p class="a-help">' + __( 'Tap the cover that looks like your copy.', 'stubli' ) + '</p><ul class="a-lib-grid a-lib-covers">' + d.covers.map( function ( c, i ) { return '<li><button type="button" class="a-lib-pick" data-lib-cover="' + i + '" aria-pressed="' + ( d.pick === c.url ) + '" aria-label="' + esc( [ c.title, c.author, c.year !== '0' ? c.year : '' ].filter( Boolean ).join( ', ' ) ) + '"><img class="a-lib-cover" src="' + esc( c.url ) + '" alt="" loading="lazy">' + ( c.year !== '0' ? '<span class="muted">' + esc( c.year ) + '</span>' : '' ) + '</button></li>'; } ).join( '' ) + '</ul>' : '<p class="a-help">' + __( 'Open Library found no covers for this title. Check the spelling, add the author, or take a photo.', 'stubli' ) + '</p>' ) : '' ) +
				'<p class="a-help" role="status" data-lib-covers-msg></p>' + '</section>' : '' ) +
			( isBook && ! id ? '<section class="a-card"><h2 class="a-label" id="a-lb-is">' + __( 'This book is', 'stubli' ) + '</h2><div class="a-chips" role="radiogroup" aria-labelledby="a-lb-is">' +
				'<button type="button" class="a-chip" role="radio" aria-checked="' + ! d.just + '" data-lb-just="0">' + ( ! d.just ? icon( 'check', 16 ) : '' ) + __( 'On my shelf to lend', 'stubli' ) + '</button>' +
				'<button type="button" class="a-chip" role="radio" aria-checked="' + d.just + '" data-lb-just="1">' + ( d.just ? icon( 'check', 16 ) : '' ) + __( 'Just reading it', 'stubli' ) + '</button></div>' +
				'<p class="a-help">' + ( d.just ? __( 'It shows only under Now reading, never as something to borrow. Good for a library book or an e-book. It leaves when you tap Finished.', 'stubli' ) : __( 'On your shelf, ready to lend.', 'stubli' ) ) + '</p></section>' : '' ) +
			( id ? '' : '<section class="a-card">' + libAudience( d.friends ) + '</section>' ) +
			'<div class="a-actions"><button type="button" class="a-btn" data-lb-save>' + ( id ? __( 'Save', 'stubli' ) : ( d.just ? __( 'Add to Now reading', 'stubli' ) : __( 'Add to my Library', 'stubli' ) ) ) + '</button><a class="a-btn quiet" href="' + ( id ? '#library/' + id : '#library' ) + '">' + __( 'Cancel', 'stubli' ) + '</a></div></main>';
		lib.msg = '';
		var keep = function () { d.f = { title: $( '#a-lb-title' ).value, note: $( '#a-lb-note' ).value }; if ( isBook ) { d.f.author = $( '#a-lb-author' ).value; d.f.year = $( '#a-lb-year' ).value; } };
		$$( '[data-lb-just]' ).forEach( function ( c ) { c.addEventListener( 'click', function () { keep(); d.just = c.dataset.lbJust === '1'; viewLibraryBookForm( id, kind ); } ); } );
		libBindAudience( function () { return d.friends; }, function ( v ) { keep(); d.friends = v; viewLibraryBookForm( id, kind ); } );
		var pick = $( '[data-lib-photo]' );
		if ( pick ) { pick.addEventListener( 'change', function () {
			var f = pick.files && pick.files[ 0 ]; if ( ! f ) { return; }
			keep(); $( '[data-lib-photo-msg]' ).textContent = __( 'Adding the photo…', 'stubli' );
			resized( f ).then( function ( blob ) { var fd = new FormData(); fd.append( 'photo', blob, 'library.jpg' ); return send( 'POST', 'library/photo', fd ); } ).then( function ( r ) {
				d.photo = r; d.pick = null; viewLibraryBookForm( id, kind );
			}, function ( e ) { $( '[data-lib-photo-msg]' ).textContent = ( e && e.message ) || __( 'That photo didn\'t upload. Try again in a moment.', 'stubli' ); } );
		} ); }
		var findCovers = $( '[data-lib-covers]' );
		if ( findCovers ) { findCovers.addEventListener( 'click', function () {
			var t = $( '#a-lb-title' ).value.trim();
			if ( ! t ) { $( '#a-lb-title' ).focus(); $( '[data-lib-covers-msg]' ).textContent = __( 'Type the title first.', 'stubli' ); return; }
			keep(); findCovers.disabled = true; $( '[data-lib-covers-msg]' ).textContent = __( 'Looking on Open Library…', 'stubli' );
			send( 'GET', 'library/covers?title=' + encodeURIComponent( t ) + '&author=' + encodeURIComponent( $( '#a-lb-author' ).value.trim() ) ).then( function ( r ) {
				d.covers = r; viewLibraryBookForm( id, kind ); var g = $( '.a-lib-covers' ); if ( g ) { g.scrollIntoView( { block: 'nearest' } ); }
			}, function ( e ) { findCovers.disabled = false; $( '[data-lib-covers-msg]' ).textContent = e.message; } );
		} ); }
		$$( '[data-lib-cover]' ).forEach( function ( c ) { c.addEventListener( 'click', function () { keep(); d.pick = d.covers[ +c.dataset.libCover ].url; d.photo = null; viewLibraryBookForm( id, kind ); var cv = $( '.a-lib-cover-big' ); if ( cv ) { cv.scrollIntoView( { block: 'center' } ); } } ); } );
		$( '[data-lb-save]' ).addEventListener( 'click', function ( e ) {
			var title = $( '#a-lb-title' ).value.trim();
			if ( ! title ) { $( '#a-lb-title' ).focus(); return; }
			e.target.disabled = true; e.target.textContent = __( 'Saving…', 'stubli' );
			var f = { kind: kind, title: title, author: isBook ? $( '#a-lb-author' ).value.trim() : '', year: isBook ? $( '#a-lb-year' ).value.trim() : '', note: $( '#a-lb-note' ).value.trim(), isbn: b.isbn || '', coverUrl: id || ! isBook ? '' : ( b.coverUrl || '' ) };
			if ( d.photo ) { f.coverId = d.photo.id; } else if ( d.pick ) { f.coverUrl = d.pick; f.coverPick = true; }
			if ( ! id ) { f.friends = d.friends; if ( isBook ) { f.just = d.just; } }
			send( 'POST', id ? 'library/' + id : 'library', f ).then( function ( saved ) {
				if ( id ) { lib.books = lib.books.map( function ( x ) { return x.id === id ? saved : x; } ); } else { lib.books.unshift( saved ); } lib.loaded = false; // Reload, so it sits in your order (A to Z puts it among the rest).
				lib.found = null; lib.draft = null; lib.msg = id ? __( 'Saved.', 'stubli' ) : ( saved.just ? _f( __( 'Added %s to Now reading.', 'stubli' ), saved.title ) : _f( __( 'Added %s to your Library.', 'stubli' ), saved.title ) );
				location.hash = id ? '#library/' + id : '#library';
			}, function ( err ) { lib.msg = err.message; viewLibraryBookForm( id, kind ); } );
		} );
	}
	// One thing: who can see it, Now reading, lend it, it's back, change it, take it off the shelf.
	function viewLibraryBook( id ) {
		if ( ! lib.loaded ) { libLoad( function () { viewLibraryBook( id ); } ); return; }
		var b = libBook( id );
		if ( ! b ) { goReplace( '#library' ); return; }
		var kind = b.kind || 'book', isBook = kind === 'book';
		var day = function ( d ) { return d ? new Date( d + 'T12:00:00' ).toLocaleDateString( undefined, { day: 'numeric', month: 'short' } ) : ''; };
		var since = b.loan ? day( b.loan.since ) : '', readSince = day( b.reading );
		var readCard = ! isBook ? '' : ( b.reading ? '<section class="a-card"><p><strong>' + __( 'Now reading', 'stubli' ) + '</strong>' + ( readSince ? ' · ' + esc( _f( __( 'since %s', 'stubli' ), readSince ) ) : '' ) + '</p><button type="button" class="a-btn" data-lb-finish>' + __( 'Finished', 'stubli' ) + '</button><p class="a-help">' + ( b.just ? __( 'It leaves your Library: you were just reading it.', 'stubli' ) : __( 'It goes back on your shelf, ready to lend.', 'stubli' ) ) + '</p></section>' :
			( b.loan ? '' : '<section class="a-card"><button type="button" class="a-btn quiet" data-lb-read>' + __( 'I\'m reading this', 'stubli' ) + '</button><p class="a-help">' + __( 'It shows under Now reading. While you read it, it isn\'t offered to borrow.', 'stubli' ) + '</p></section>' ) );
		var lendCard = b.just ? '' : ( b.loan ? '<section class="a-card"><p><strong>' + esc( _f( __( 'With %s', 'stubli' ), b.loan.name ) ) + '</strong>' + ( since ? ' · ' + esc( _f( __( 'since %s', 'stubli' ), since ) ) : '' ) + '</p><p class="a-help">' + __( 'Only you see this. Visitors see "On loan".', 'stubli' ) + '</p><button type="button" class="a-btn" data-lb-back>' + __( 'It\'s back', 'stubli' ) + '</button></section>' :
			( b.reading ? '' : '<section class="a-card"><h2>' + __( 'Lend it', 'stubli' ) + '</h2><label class="a-label" for="a-lb-who">' + __( 'Who has it? A first name is enough.', 'stubli' ) + '</label><input id="a-lb-who" class="a-field" maxlength="80" list="a-lb-people" autocomplete="off">' +
				'<datalist id="a-lb-people">' + lib.people.map( function ( p ) { return '<option value="' + esc( p.name ) + '">'; } ).join( '' ) + '</datalist>' +
				'<p class="a-help">' + __( 'Only you see the name. Visitors see "On loan".', 'stubli' ) + '</p><button type="button" class="a-btn" data-lb-lend>' + __( 'Mark as on loan', 'stubli' ) + '</button></section>' ) );
		root.innerHTML = arrangeHead( '#library', libKind( kind )[ 4 ] ) + '<main class="a-main" id="main">' +
			( lib.msg ? '<div class="a-notice calm" role="status">' + esc( lib.msg ) + '</div>' : '' ) +
			'<section class="a-card"><div class="a-lib-book">' + libCover( b, 'a-lib-cover a-lib-cover-big' ) + '<div><h2>' + esc( b.title ) + '</h2>' + ( b.author || b.year ? '<p class="muted">' + esc( [ b.author, b.year ].filter( Boolean ).join( ' · ' ) ) + '</p>' : '' ) + ( b.note ? '<p>' + esc( b.note ) + '</p>' : '' ) + '</div></div></section>' +
			readCard + lendCard +
			'<section class="a-card">' + libAudience( b.friends ) + '</section>' +
			'<section class="a-card"><div class="a-actions"><a class="a-btn quiet" href="#library/' + id + '/edit">' + __( 'Change details', 'stubli' ) + '</a><button type="button" class="a-btn quiet" data-lb-remove>' + __( 'Take it off the shelf', 'stubli' ) + '</button></div></section></main>';
		lib.msg = '';
		var done = function ( saved, msg ) { lib.books = lib.books.map( function ( x ) { return x.id === id ? saved : x; } ); lib.msg = msg; viewLibraryBook( id ); };
		var fail = function ( e ) { lib.msg = e.message; viewLibraryBook( id ); };
		libBindAudience( function () { return !! b.friends; }, function ( v ) {
			send( 'POST', 'library/' + id, { title: b.title, author: b.author, year: b.year, note: b.note, isbn: b.isbn || '', kind: kind, friends: v } ).then( function ( s ) { done( s, v ? __( 'Friends only now. It\'s off your page.', 'stubli' ) : __( 'Everyone can see it on your page now.', 'stubli' ) ); }, fail );
		} );
		var lend = $( '[data-lb-lend]' );
		if ( lend ) { lend.addEventListener( 'click', function () {
			var who = $( '#a-lb-who' ).value.trim(); if ( ! who ) { $( '#a-lb-who' ).focus(); return; }
			var p = lib.people.filter( function ( x ) { return x.name === who; } )[ 0 ];
			lend.disabled = true;
			send( 'POST', 'library/' + id, { loan: { name: who, site: p ? p.site : '' } } ).then( function ( s ) { done( s, _f( __( 'On loan to %s.', 'stubli' ), who ) ); }, fail );
		} ); }
		var back = $( '[data-lb-back]' );
		if ( back ) { back.addEventListener( 'click', function () { back.disabled = true; send( 'POST', 'library/' + id, { loan: null } ).then( function ( s ) { done( s, __( 'Welcome back. It\'s on your shelf again.', 'stubli' ) ); }, fail ); } ); }
		var read = $( '[data-lb-read]' );
		if ( read ) { read.addEventListener( 'click', function () { read.disabled = true; send( 'POST', 'library/' + id, { reading: true } ).then( function ( s ) { done( s, __( 'It\'s under Now reading. Enjoy it.', 'stubli' ) ); }, fail ); } ); }
		var fin = $( '[data-lb-finish]' );
		if ( fin ) { fin.addEventListener( 'click', function () {
			fin.disabled = true;
			send( 'POST', 'library/' + id, { reading: false } ).then( function ( s ) {
				if ( s && s.removed ) { lib.books = lib.books.filter( function ( x ) { return x.id !== id; } ); lib.msg = _f( __( 'Finished %s. It\'s left your Library.', 'stubli' ), b.title ); location.hash = '#library'; return; }
				done( s, __( 'Finished. It\'s back on your shelf, ready to lend.', 'stubli' ) );
			}, fail );
		} ); }
		$( '[data-lb-remove]' ).addEventListener( 'click', function ( e ) {
			if ( e.target.dataset.sure !== '1' ) { e.target.dataset.sure = '1'; e.target.textContent = _f( __( 'Take %s off the shelf? Tap again', 'stubli' ), b.title ); return; }
			e.target.disabled = true;
			send( 'DELETE', 'library/' + id ).then( function () { lib.books = lib.books.filter( function ( x ) { return x.id !== id; } ); lib.msg = _f( __( 'Took %s off your shelf.', 'stubli' ), b.title ); location.hash = '#library'; } );
		} );
	}
	// Find in Libraries (0.62.0): search the Libraries of the people you follow and the people they follow.
	function libFindForm( q ) {
		return '<section class="a-card a-find-card"><form class="a-find-form" role="search" data-find-form><label class="sr" for="a-find-q">' + __( 'Find something nearby', 'stubli' ) + '</label>' +
			'<input id="a-find-q" class="a-field" type="search" maxlength="80" enterkeyhint="search" autocomplete="off" placeholder="' + esc( __( 'Find something nearby', 'stubli' ) ) + '" value="' + esc( q ) + '">' +
			'<button type="submit" class="a-btn quiet">' + __( 'Find', 'stubli' ) + '</button></form>' +
			'<p class="a-help">' + __( 'Searches the Libraries and skills of the people you follow, and the people they follow.', 'stubli' ) + '</p></section>';
	}
	function libBindFindForm() {
		var f = $( '[data-find-form]' );
		if ( ! f ) { return; }
		f.addEventListener( 'submit', function ( e ) {
			e.preventDefault();
			var q = $( '#a-find-q' ).value.trim();
			if ( q.length < 2 && ! lib.find.kind ) { $( '#a-find-q' ).focus(); return; }
			libFindRun( q, lib.find.kind );
		} );
	}
	function libFindRun( q, kind, keepMsg ) {
		var fd = lib.find;
		if ( ! keepMsg ) { fd.msg = ''; }
		fd.q = q; fd.kind = kind || ''; fd.res = null; fd.err = ''; fd.open = ''; fd.busy = true;
		if ( location.hash !== '#library/find' ) { location.hash = '#library/find'; } else { viewLibraryFind(); }
		send( 'GET', 'library/find?q=' + encodeURIComponent( q ) + '&kind=' + encodeURIComponent( fd.kind ) ).then( function ( r ) {
			if ( fd.q !== q || fd.kind !== ( kind || '' ) ) { return; }
			fd.busy = false; fd.res = ( r && r.results ) || [];
			if ( location.hash === '#library/find' ) { viewLibraryFind(); }
		}, function ( e ) {
			fd.busy = false; fd.err = e.message;
			if ( location.hash === '#library/find' ) { viewLibraryFind(); }
		} );
	}
	function viewLibraryFind() {
		var fd = lib.find, res = fd.res || [];
		if ( ! pp.loaded && ! fd.ppAsked ) { fd.ppAsked = true; loadFollows().then( function () { if ( location.hash === '#library/find' ) { viewLibraryFind(); } } ); }
		var kinds = '<div class="a-chips a-lib-chips" role="group" aria-label="' + esc( __( 'Show', 'stubli' ) ) + '"><button type="button" class="a-chip" aria-pressed="' + ( ! fd.kind ) + '" data-find-kind="">' + __( 'All', 'stubli' ) + '</button>' +
			libKinds().map( function ( k ) { var on = fd.kind === k[ 0 ]; return '<button type="button" class="a-chip a-lib-chip' + ( on ? ' is-on' : '' ) + '" aria-pressed="' + on + '" data-find-kind="' + k[ 0 ] + '"' + ( on ? '' : ' aria-label="' + esc( k[ 3 ] ) + '" title="' + esc( k[ 3 ] ) + '"' ) + '><span aria-hidden="true">' + k[ 5 ] + '</span>' + ( on ? ' ' + esc( k[ 3 ] ) : '' ) + '</button>'; } ).join( '' ) + '</div>';
		var list = '';
		if ( fd.busy ) {
			list = '<p class="muted" role="status">' + __( 'Looking…', 'stubli' ) + '</p>';
		} else if ( fd.err ) {
			list = '<div class="a-notice" role="alert">' + esc( fd.err ) + '</div>';
		} else if ( fd.res && ! res.length ) {
			list = '<section class="a-card"><p><strong>' + ( fd.q ? esc( _f( __( 'Nobody you follow has “%s” listed.', 'stubli' ), fd.q ) ) : fd.kind === 'skill' ? __( 'Nobody you follow has a skill listed yet.', 'stubli' ) : __( 'Nothing like that in the Libraries of the people you follow.', 'stubli' ) ) + '</strong></p>' +
				( pp.loaded && ! pp.list.length ? '<p class="muted">' + __( 'Follow some people first: this searches their Libraries.', 'stubli' ) + '</p><a class="a-btn quiet" href="#discover">' + __( 'Open Following', 'stubli' ) + '</a>' : '<p class="muted">' + __( 'Try another word, or write to the people you follow.', 'stubli' ) + '</p>' ) + '</section>';
		} else if ( res.length ) {
			list = '<ul class="a-find-list">' + res.map( function ( r ) {
				var b = r.item, key = originOf( r.site ) + '|' + b.id, open = fd.open === key, first = libFirst( r.name ) || hostOf( r.site );
				var badge = b.onLoan ? __( 'On loan', 'stubli' ) : ( b.reading ? __( 'Now reading', 'stubli' ) : ( b.friends ? __( 'For friends', 'stubli' ) : '' ) );
				var who = [ first, r.area ].filter( Boolean ).join( ' · ' ) + ( r.via && r.via.length ? ' · ' + _f( __( 'via %s', 'stubli' ), r.via.join( ', ' ) ) : '' );
				var more = '';
				if ( open ) {
					more = '<div class="a-find-more">' + ( b.note ? '<p>' + esc( b.note ) + '</p>' : '' );
					if ( b.card ) {
						// On their profile's card (0.89.0): ask by letter once they follow you back.
						var so = originOf( r.site ), page = '<a class="a-btn quiet" href="' + ( r.follow ? '#friend/' + r.follow : esc( r.site ) + '" target="_blank" rel="noopener' ) + '">' + esc( _f( __( 'See %s\'s page', 'stubli' ), first ) ) + '</a>';
						more += r.can_ask ? '<div class="a-actions"><a class="a-btn" href="#letters/' + encodeURIComponent( so ) + '/write/s">' + __( 'Ask for help', 'stubli' ) + '</a>' + page + '</div>' :
							'<p class="a-help">' + esc( r.follow ? _f( __( 'Once %s follows you back, you can ask from here.', 'stubli' ), first ) : _f( __( 'Follow %1$s to ask. Once %1$s follows you back, you can ask from here.', 'stubli' ), first ) ) + '</p><div class="a-actions">' +
							( r.follow ? '' : '<button type="button" class="a-btn" data-find-follow="' + esc( r.site ) + '">' + esc( _f( __( 'Follow %s', 'stubli' ), first ) ) + '</button>' ) + page + '</div>';
					} else if ( r.follow ) {
						more += b.onLoan ? '<p class="muted">' + __( 'On loan just now.', 'stubli' ) + '</p>' : '';
						more += '<div class="a-actions"><a class="a-btn" href="#library/of/' + r.follow + '" data-find-of="' + b.id + '">' + ( b.onLoan || b.reading ? esc( _f( __( 'Open %s\'s Library', 'stubli' ), first ) ) : ( b.kind === 'skill' ? __( 'Ask for help', 'stubli' ) : __( 'Ask to borrow', 'stubli' ) ) ) + '</a></div>';
					} else {
						more += '<p class="a-help">' + esc( _f( __( 'Follow %1$s to ask. Once %1$s follows you back, you can ask from here.', 'stubli' ), first ) ) + '</p>' +
							'<div class="a-actions"><button type="button" class="a-btn" data-find-follow="' + esc( r.site ) + '">' + esc( _f( __( 'Follow %s', 'stubli' ), first ) ) + '</button><a class="a-btn quiet" href="' + esc( r.site.replace( /\/?$/, '/' ) + 'library/' ) + '" target="_blank" rel="noopener">' + esc( _f( __( 'See %s\'s Library', 'stubli' ), first ) ) + '</a></div>';
					}
					more += '</div>';
				}
				return '<li class="a-find-row' + ( open ? ' is-open' : '' ) + '"><button type="button" class="a-find-pick" aria-expanded="' + open + '" data-find-open="' + esc( key ) + '">' + libCover( b ) +
					'<span class="a-find-txt"><span class="a-lib-t">' + esc( b.title ) + '</span><span class="muted">' + esc( b.author || libKind( b.kind )[ 4 ] ) + ( badge ? ' · ' + esc( badge ) : '' ) + '</span><span class="muted">' + esc( who ) + '</span></span></button>' + more + '</li>';
			} ).join( '' ) + '</ul><p class="muted a-find-end">' + __( 'That\'s everything for now.', 'stubli' ) + '</p>';
		}
		root.innerHTML = arrangeHead( '#library', __( 'Find nearby', 'stubli' ) ) + '<main class="a-main" id="main">' + libFindForm( fd.q ) + kinds +
			( fd.msg ? '<div class="a-notice calm" role="status">' + esc( fd.msg ) + '</div>' : '' ) + list + '</main>';
		libBindFindForm();
		$$( '[data-find-kind]' ).forEach( function ( c ) { c.addEventListener( 'click', function () {
			var q = $( '#a-find-q' ).value.trim(), k = c.dataset.findKind;
			if ( q.length < 2 && ! k ) { lib.find.kind = ''; lib.find.res = null; viewLibraryFind(); return; }
			libFindRun( q, k );
		} ); } );
		$$( '[data-find-open]' ).forEach( function ( c ) { c.addEventListener( 'click', function () { fd.open = fd.open === c.dataset.findOpen ? '' : c.dataset.findOpen; viewLibraryFind(); var row = $( '.a-find-row.is-open' ); if ( row ) { row.scrollIntoView( { block: 'nearest' } ); } } ); } );
		$$( '[data-find-of]' ).forEach( function ( a ) { a.addEventListener( 'click', function () { lib.of = null; lib.ofSel = +a.dataset.findOf; } ); } );
		$$( '[data-find-follow]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			b.disabled = true;
			var r = res.filter( function ( x ) { return x.site === b.dataset.findFollow; } )[ 0 ], first = r ? ( libFirst( r.name ) || hostOf( r.site ) ) : '';
			send( 'POST', 'follows', { url: b.dataset.findFollow } ).then( function () {
				pp.loaded = false;
				fd.msg = _f( r && r.item.kind === 'skill' ? __( 'You\'re following %1$s. Once %1$s follows you back, you can ask for help.', 'stubli' ) : __( 'You\'re following %1$s. Once %1$s follows you back, you can ask to borrow.', 'stubli' ), first );
				libFindRun( fd.q, fd.kind, true );
			}, function ( e ) { b.disabled = false; fd.msg = e.message; viewLibraryFind(); } );
		} ); } );
	}
	// What you can do with one of their things: ask to borrow it (0.48.0), or write to them.
	function libAskBits( o, sel, fid, first ) {
		var mine = lib.news.borrowed.filter( function ( e ) { return hostOf( e.site ) === hostOf( o.site ) && e.item === sel.id; } )[ 0 ];
		var write = '<a class="a-text-btn" href="#letters/' + encodeURIComponent( o.site ) + '">' + esc( _f( __( 'Write to %s instead', 'stubli' ), first ) ) + '</a>';
		if ( sel.kind === 'skill' ) {
			// A skill (0.64.0): ask for help; nothing is lent, so no On loan and no Borrowed.
			if ( mine && mine.state === 'asked' ) { return '<p class="muted">' + esc( _f( __( 'You asked. %s\'s answer comes to your What\'s new.', 'stubli' ), first ) ) + '</p>' + write; }
			if ( mine && mine.state === 'helped' ) { return '<p class="muted">' + esc( _f( __( '%s is happy to help. Agree a time in Letters.', 'stubli' ), first ) ) + '</p>' + write; }
			return '<div class="a-actions"><a class="a-btn" href="#library/of/' + fid + '/ask/' + sel.id + '">' + __( 'Ask for help', 'stubli' ) + '</a></div>' + write;
		}
		if ( mine && mine.state === 'asked' ) { return '<p class="muted">' + esc( _f( __( 'You asked. %s\'s answer comes to your What\'s new.', 'stubli' ), first ) ) + '</p>' + write; }
		if ( mine && ( mine.state === 'borrowed' || mine.state === 'returning' ) ) { return '<p class="muted">' + __( 'You have it. It\'s in your Library under Borrowed.', 'stubli' ) + '</p>'; }
		if ( sel.onLoan ) { return '<p class="muted">' + __( 'On loan just now.', 'stubli' ) + '</p>' + write; }
		if ( sel.reading || sel.just ) { return '<p class="muted">' + esc( _f( __( '%s is reading it just now.', 'stubli' ), first ) ) + '</p>'; }
		return '<div class="a-actions"><a class="a-btn" href="#library/of/' + fid + '/ask/' + sel.id + '">' + __( 'Ask to borrow', 'stubli' ) + '</a></div>' + write;
	}
	function viewLibraryAsk( fid, item ) {
		var o = lib.of && lib.of.id === fid ? lib.of : null, b = o && ( o.items || [] ).filter( function ( x ) { return x.id === item; } )[ 0 ];
		if ( ! b ) { goReplace( '#library/of/' + fid ); return; }
		var first = libFirst( o.name ), back = '#library/of/' + fid, skill = b.kind === 'skill';
		root.innerHTML = arrangeHead( back, skill ? __( 'Ask for help', 'stubli' ) : __( 'Ask to borrow', 'stubli' ) ) + '<main class="a-main" id="main">' +
			( lib.askMsg ? '<div class="a-notice" role="alert">' + esc( lib.askMsg ) + '</div>' : '' ) +
			'<section class="a-card"><div class="a-lib-book">' + libCover( b ) + '<div><h2>' + esc( b.title ) + '</h2><p class="muted">' + esc( [ _f( __( 'from %s', 'stubli' ), first ), o.area ].filter( Boolean ).join( ' · ' ) ) + '</p>' + ( o.handover && ! skill ? '<p class="a-help">' + esc( o.handover ) + '</p>' : '' ) + '</div></div></section>' +
			'<section class="a-card"><label class="a-label" for="a-ask-note">' + esc( _f( __( 'A note for %s (optional)', 'stubli' ), first ) ) + '</label><textarea id="a-ask-note" class="a-field" maxlength="280" rows="3" placeholder="' + esc( skill ? __( 'e.g. My back brake squeaks. Saturday morning?', 'stubli' ) : __( 'e.g. Could I borrow it for a couple of weeks? I can pick it up on Saturday.', 'stubli' ) ) + '">' + esc( lib.askNote || '' ) + '</textarea>' +
			'<p class="a-help">' + esc( _f( __( 'Only %s sees this. The answer comes to your What\'s new.', 'stubli' ), first ) ) + '</p></section>' +
			'<div class="a-actions"><button type="button" class="a-btn" data-ask-send>' + __( 'Send request', 'stubli' ) + '</button><a class="a-btn quiet" href="' + back + '">' + __( 'Cancel', 'stubli' ) + '</a></div></main>';
		lib.askMsg = '';
		$( '[data-ask-send]' ).addEventListener( 'click', function ( e ) {
			var note = $( '#a-ask-note' ).value.trim(); lib.askNote = note;
			e.target.disabled = true; e.target.textContent = __( 'Sending…', 'stubli' );
			send( 'POST', 'library/ask', { follow: fid, item: item, note: note, shown: { title: b.title, author: b.author, cover: b.cover, kind: b.kind } } ).then( function ( entry ) {
				lib.askNote = ''; lib.news.borrowed = [ entry ].concat( lib.news.borrowed.filter( function ( x ) { return x.key !== entry.key; } ) );
				lib.ofMsg = _f( __( 'Sent. %s\'s answer comes to your What\'s new.', 'stubli' ), first ); location.hash = back;
			}, function ( err ) {
				if ( err && err.code === 'stubli_not_followed' ) { lib.ofMsg = err.message; lib.ofNotFollowed = true; location.hash = back; return; }
				lib.askMsg = ( err && err.message ) || __( 'That didn\'t send. Try again in a moment.', 'stubli' ); viewLibraryAsk( fid, item );
			} );
		} );
	}
	// Someone you follow: their Library, in your app. Friends-only things show when they ticked you as a friend.
	function viewLibraryOf( fid ) {
		var o = lib.of && lib.of.id === fid ? lib.of : null;
		var person = pp.list.filter( function ( x ) { return +x.id === fid; } )[ 0 ], pname = ( o && o.name ) || ( person && ( person.name || hostOf( person.site_url ) ) ) || '';
		var head = arrangeHead( '#discover', pname ? _f( __( '%s\'s Library', 'stubli' ), unent( pname ) ) : __( 'Library', 'stubli' ) );
		if ( ! o ) {
			root.innerHTML = head + '<main class="a-main" id="main"><p class="muted" role="status">' + __( 'Loading…', 'stubli' ) + '</p></main>';
			Promise.all( [ send( 'GET', 'library/of/' + fid ), libNews() ] ).then( function ( rr ) { var r = rr[ 0 ]; lib.of = r; lib.ofKind = 'all'; if ( location.hash === '#library/of/' + fid ) { viewLibraryOf( fid ); } }, function ( e ) { if ( location.hash === '#library/of/' + fid ) { root.innerHTML = head + '<main class="a-main" id="main"><div class="a-notice" role="alert">' + esc( e.message ) + '</div></main>'; } } );
			return;
		}
		var first = unent( String( o.name || pname ).split( /\s+/ )[ 0 ] );
		if ( ! o.on ) {
			root.innerHTML = head + '<main class="a-main" id="main"><section class="a-card"><p>' + esc( _f( __( '%s hasn\'t added a Library yet.', 'stubli' ), first ) ) + '</p></section></main>';
			return;
		}
		var items = o.items || [], reading = libReading( items ), shelf = items.filter( function ( b ) { return ! b.just; } );
		var kind = lib.ofKind || 'all';
		var shown = shelf.filter( function ( b ) { return kind === 'all' || b.kind === kind; } );
		var tile = function ( b, badge ) { return '<li><button type="button" class="a-lib-pick" data-of-item="' + b.id + '">' + libCover( b ) + ( badge ? '<span class="a-lib-badge' + ( badge[ 1 ] ? ' ' + badge[ 1 ] : '' ) + '">' + esc( badge[ 0 ] ) + '</span>' : '' ) + '<span class="a-lib-t">' + esc( b.title ) + '</span>' + ( b.author ? '<span class="muted">' + esc( b.author ) + '</span>' : '' ) + '</button></li>'; };
		var sel = items.filter( function ( b ) { return b.id === lib.ofSel; } )[ 0 ];
		root.innerHTML = head + '<main class="a-main" id="main">' +
			( lib.ofMsg ? '<div class="a-notice' + ( lib.ofNotFollowed ? '' : ' calm' ) + '" role="status">' + esc( lib.ofMsg ) + ( lib.ofNotFollowed ? ' <a href="#letters/' + encodeURIComponent( o.site ) + '">' + esc( _f( __( 'Write to %s', 'stubli' ), first ) ) + '</a>' : '' ) + '</div>' : '' ) +
			( o.friend ? '<p class="a-help">' + esc( _f( __( '%s ticked you as a friend, so you also see what\'s for friends only.', 'stubli' ), first ) ) + '</p>' : '' ) +
			( reading.length ? '<section class="a-card"><h2 class="a-caps">' + __( 'Now reading', 'stubli' ) + '</h2><ul class="a-lib-grid a-lib-reading">' + reading.map( function ( b ) { return tile( b, b.friends ? [ __( 'For friends', 'stubli' ), 'is-friends' ] : null ); } ).join( '' ) + '</ul></section>' : '' ) +
			'<section class="a-card">' + ( o.area || o.handover ? '<p class="a-lib-where">' + icon( 'place', 16 ) + esc( [ o.area, o.handover ].filter( Boolean ).join( ' · ' ) ) + '</p>' : '' ) +
			( shelf.length ? libChips( shelf, kind, 'of-kind' ) + '<ul class="a-lib-grid">' + shown.map( function ( b ) { return tile( b, b.onLoan ? [ __( 'On loan', 'stubli' ), 'is-light' ] : ( b.reading ? [ __( 'Now reading', 'stubli' ), 'is-light' ] : ( b.friends ? [ __( 'For friends', 'stubli' ), 'is-friends' ] : null ) ) ); } ).join( '' ) + '</ul>' : '<p class="muted">' + esc( _f( __( 'Nothing on %s\'s shelf yet.', 'stubli' ), first ) ) + '</p>' ) +
			'</section>' +
			( sel ? '<section class="a-card a-lib-sel" tabindex="-1"><div class="a-lib-book">' + libCover( sel, 'a-lib-cover a-lib-cover-big' ) + '<div><h2>' + esc( sel.title ) + '</h2>' + ( sel.author || sel.year ? '<p class="muted">' + esc( [ sel.author, sel.year ].filter( Boolean ).join( ' · ' ) ) + '</p>' : '' ) + ( sel.note ? '<p>' + esc( sel.note ) + '</p>' : '' ) +
				libAskBits( o, sel, fid, first ) + '</div></div></section>' : '' ) +
			'</main>';
		lib.ofMsg = ''; lib.ofNotFollowed = false;
		$$( '[data-of-kind]' ).forEach( function ( c ) { c.addEventListener( 'click', function () { lib.ofKind = c.dataset.ofKind; viewLibraryOf( fid ); } ); } );
		$$( '[data-of-item]' ).forEach( function ( c ) { c.addEventListener( 'click', function () { lib.ofSel = +c.dataset.ofItem; viewLibraryOf( fid ); var s = $( '.a-lib-sel' ); if ( s ) { s.scrollIntoView( { block: 'nearest' } ); s.focus( { preventScroll: true } ); } } ); } );
	}
	function viewLinks() {
		if ( ! fav.loaded ) { favLoad( function () { if ( location.hash === '#links' ) { viewLinks(); } } ); return; }
		var secs = favSections(), full = fav.items.length >= FAV_MAX;
		root.innerHTML = arrangeHead( '#you', __( 'Favourites', 'stubli' ) ) + '<main class="a-main" id="main">' +
			'<section class="a-card"><h2>' + __( 'Your favourites', 'stubli' ) + '</h2><p class="muted">' + __( 'Places, shops and websites you love. They show in the Favourites tab on your page.', 'stubli' ) + '</p>' +
			( fav.items.length ? '' : '<p class="muted">' + __( 'Nothing here yet. A café you love, a bookshop, a friend\'s website?', 'stubli' ) + '</p>' ) +
			secs.map( function ( s ) {
				return ( s.group ? '<h3 class="a-label">' + esc( s.group ) + '</h3>' : '' ) + '<ol class="a-fav">' + s.idx.map( function ( i, k ) {
					var it = fav.items[ i ], sub = it.note || hostOf( it.url );
					return '<li><a class="a-fav-row" href="#links/' + i + '"><span><strong>' + esc( it.label ) + '</strong>' + ( sub ? '<span class="muted">' + esc( sub ) + '</span>' : '' ) + '</span>' + icon( 'pen', 16 ) + '<span class="sr">' + __( 'Edit', 'stubli' ) + '</span></a>' +
						'<button type="button" class="a-icon-btn" data-fav-move="' + i + '" data-dir="-1"' + ( k === 0 ? ' disabled' : '' ) + ' aria-label="' + esc( _f( __( 'Move %s up', 'stubli' ), it.label ) ) + '">' + icon( 'up', 18 ) + '</button>' +
						'<button type="button" class="a-icon-btn" data-fav-move="' + i + '" data-dir="1"' + ( k === s.idx.length - 1 ? ' disabled' : '' ) + ' aria-label="' + esc( _f( __( 'Move %s down', 'stubli' ), it.label ) ) + '">' + icon( 'down', 18 ) + '</button></li>';
				} ).join( '' ) + '</ol>';
			} ).join( '' ) +
			'<div class="a-actions">' + ( full ? '<p class="a-help">' + __( 'That\'s 100 favourites, the most a page can keep.', 'stubli' ) + '</p>' : '<a class="a-btn" href="#links/new">' + icon( 'plus', 18 ) + __( 'Add a favourite', 'stubli' ) + '</a>' ) +
			( fav.groups.length ? '<a class="a-btn quiet" href="#links/groups">' + __( 'Edit groups', 'stubli' ) + '</a>' : '' ) + '</div>' +
			'<p class="a-help" aria-live="polite" data-fav-msg>' + esc( fav.msg ) + '</p></section>' +
			'<section class="a-card"><h2>' + __( 'Sites you follow', 'stubli' ) + '</h2><p class="muted">' + __( 'The ones you follow publicly show under your favourites. Change the list in Following.', 'stubli' ) + '</p>' +
			( pp.list.length ? '<ul class="a-lk-sites">' + pp.list.map( function ( f ) { return '<li><strong>' + esc( f.name || hostOf( f.site_url ) ) + '</strong> <span class="muted">' + esc( hostOf( f.site_url ) ) + '</span></li>'; } ).join( '' ) + '</ul>' : '<p class="muted">' + __( 'You don\'t follow anyone yet.', 'stubli' ) + '</p>' ) +
			'<a class="a-btn quiet" href="#discover">' + __( 'Open Following', 'stubli' ) + '</a></section></main>';
		fav.msg = '';
		$$( '[data-fav-move]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var i = +b.dataset.favMove, dir = +b.dataset.dir, g = fav.items[ i ].group, j = i + dir;
			while ( j >= 0 && j < fav.items.length && fav.items[ j ].group !== g ) { j += dir; }
			if ( j < 0 || j >= fav.items.length ) { return; }
			var items = fav.items.slice(), t = items[ i ]; items[ i ] = items[ j ]; items[ j ] = t;
			favSave( items, fav.groups, __( 'Moved.', 'stubli' ), function () { viewLinks(); var f = $( '[data-fav-move="' + j + '"][data-dir="' + dir + '"]' ); if ( f && ! f.disabled ) { f.focus(); } else if ( ( f = $( '[data-fav-move="' + j + '"]' ) ) ) { f.focus(); } } ).catch( function () {} );
		} ); } );
	}
	function viewFavEdit( at ) {
		if ( ! fav.loaded ) { favLoad( function () { route(); } ); return; }
		if ( at >= fav.items.length ) { goReplace( '#links' ); return; }
		if ( ! fav.draft || fav.at !== at ) {
			var src = at < 0 ? { label: '', url: '', note: '', group: store.get( 'stubli-last-fav-group' ) || '' } : fav.items[ at ];
			fav.draft = { label: src.label, url: src.url, note: src.note, group: fav.groups.indexOf( src.group ) > -1 ? src.group : '', newGroup: '' };
			fav.at = at; fav.adding = false; fav.confirm = false;
		}
		var d = fav.draft, full = fav.groups.length >= FAV_GROUPS;
		var chip = function ( val, label, on, attr ) { return '<button type="button" class="a-chip" role="radio" aria-checked="' + on + '" ' + attr + '>' + ( on ? icon( 'check', 16 ) : '' ) + esc( label ) + '</button>'; };
		root.innerHTML = arrangeHead( '#links', at < 0 ? __( 'Add a favourite', 'stubli' ) : __( 'Edit favourite', 'stubli' ) ) + '<main class="a-main" id="main"><section class="a-card">' +
			'<label class="a-label" for="a-fav-l">' + __( 'Name', 'stubli' ) + '</label><input id="a-fav-l" class="a-field" maxlength="60" autocomplete="off" placeholder="' + esc( __( 'Like Café Henrici', 'stubli' ) ) + '" value="' + esc( d.label ) + '">' +
			'<label class="a-label" for="a-fav-u">' + __( 'Link', 'stubli' ) + ' <span class="muted" style="font-weight:400">' + __( '(optional)', 'stubli' ) + '</span></label><input id="a-fav-u" class="a-field" type="url" inputmode="url" autocapitalize="none" spellcheck="false" placeholder="' + esc( __( 'A website or a map link', 'stubli' ) ) + '" value="' + esc( d.url ) + '">' +
			'<p class="a-help">' + __( 'For a place, paste its link from Google Maps or Apple Maps. It shows with a map pin.', 'stubli' ) + '</p>' +
			'<label class="a-label" for="a-fav-n">' + __( 'Note', 'stubli' ) + ' <span class="muted" style="font-weight:400">' + __( '(optional)', 'stubli' ) + '</span></label><input id="a-fav-n" class="a-field" maxlength="140" placeholder="' + esc( __( 'Like Best flat white in town', 'stubli' ) ) + '" value="' + esc( d.note ) + '">' +
			'<h2 class="a-label" id="a-fav-g">' + __( 'Which group?', 'stubli' ) + '</h2><div class="a-chips" role="radiogroup" aria-labelledby="a-fav-g">' +
				chip( '', __( 'None', 'stubli' ), ! fav.adding && '' === d.group, 'data-fav-g=""' ) +
				fav.groups.map( function ( g ) { return chip( g, g, ! fav.adding && d.group === g, 'data-fav-g="' + esc( g ) + '"' ); } ).join( '' ) +
				( full ? '' : chip( '', __( '+ New', 'stubli' ), fav.adding, 'data-fav-gnew' ) ) + '</div>' +
			( fav.adding ? '<label class="sr" for="a-fav-ng">' + __( 'New group name', 'stubli' ) + '</label><input id="a-fav-ng" class="a-field" maxlength="30" placeholder="' + esc( __( 'Like Coffee', 'stubli' ) ) + '" value="' + esc( d.newGroup ) + '"><p class="a-help">' + __( 'Each group is a heading on your Favourites tab. An emoji at the start is welcome.', 'stubli' ) + '</p>' :
				( '' === d.group ? '<p class="a-help">' + __( 'Favourites without a group show first.', 'stubli' ) + '</p>' : '' ) ) +
			'<div class="a-actions"><button type="button" class="a-btn" data-fav-save>' + __( 'Save', 'stubli' ) + '</button>' +
			( at < 0 ? '' : ( fav.confirm ? '<span class="a-fav-sure">' + esc( _f( __( 'Remove %s?', 'stubli' ), fav.items[ at ].label ) ) + ' <button type="button" class="a-btn quiet" data-fav-rm-yes>' + __( 'Remove', 'stubli' ) + '</button> <button type="button" class="a-btn quiet" data-fav-rm-no>' + __( 'Keep', 'stubli' ) + '</button></span>' : '<button type="button" class="a-btn quiet" data-fav-rm>' + __( 'Remove', 'stubli' ) + '</button>' ) ) +
			'</div><p class="a-help" aria-live="polite" data-fav-msg></p></section></main>';
		var read = function () { d.label = $( '#a-fav-l' ).value; d.url = $( '#a-fav-u' ).value; d.note = $( '#a-fav-n' ).value; var ng = $( '#a-fav-ng' ); if ( ng ) { d.newGroup = ng.value; } };
		$$( '[data-fav-g]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { read(); fav.adding = false; d.group = b.dataset.favG; viewFavEdit( at ); var f = $( '[data-fav-g="' + CSS.escape( d.group ) + '"]' ); if ( f ) { f.focus(); } } ); } );
		var gn = $( '[data-fav-gnew]' ); if ( gn ) { gn.addEventListener( 'click', function () { read(); fav.adding = true; viewFavEdit( at ); $( '#a-fav-ng' ).focus(); } ); }
		var say = function ( t ) { $( '[data-fav-msg]' ).textContent = t; };
		$( '[data-fav-save]' ).addEventListener( 'click', function ( e ) {
			read();
			var label = d.label.trim(), group = fav.adding ? d.newGroup.trim() : d.group;
			if ( ! label ) { say( __( 'Give it a name first, like Café Henrici.', 'stubli' ) ); $( '#a-fav-l' ).focus(); return; }
			if ( fav.adding && ! group ) { say( __( 'Give the new group a name, or choose None.', 'stubli' ) ); $( '#a-fav-ng' ).focus(); return; }
			var it = { label: label, url: d.url.trim(), note: d.note.trim(), group: group }, items = fav.items.slice(), groups = fav.groups.slice();
			if ( group && groups.indexOf( group ) < 0 ) { groups.push( group ); }
			if ( at > -1 && items[ at ].group === group ) { items[ at ] = it; } else {
				if ( at > -1 ) { items.splice( at, 1 ); }
				var last = -1; items.forEach( function ( x, k ) { if ( x.group === group ) { last = k; } } );
				items.splice( last > -1 ? last + 1 : items.length, 0, it );
			}
			var b = e.currentTarget; b.disabled = true;
			favSave( items, groups, at < 0 ? _f( __( 'Added %s. It\'s on your Favourites tab now.', 'stubli' ), label ) : __( 'Saved.', 'stubli' ), function () { store.set( 'stubli-last-fav-group', group ); fav.draft = null; location.hash = '#links'; } ).catch( function () { b.disabled = false; } );
		} );
		var rm = $( '[data-fav-rm]' ); if ( rm ) { rm.addEventListener( 'click', function () { read(); fav.confirm = true; viewFavEdit( at ); $( '[data-fav-rm-no]' ).focus(); } ); }
		var no = $( '[data-fav-rm-no]' ); if ( no ) { no.addEventListener( 'click', function () { read(); fav.confirm = false; viewFavEdit( at ); $( '[data-fav-rm]' ).focus(); } ); }
		var yes = $( '[data-fav-rm-yes]' ); if ( yes ) { yes.addEventListener( 'click', function () {
			var name = fav.items[ at ].label, items = fav.items.slice(); items.splice( at, 1 ); yes.disabled = true;
			favSave( items, fav.groups, _f( __( 'Removed %s.', 'stubli' ), name ), function () { fav.draft = null; location.hash = '#links'; } ).catch( function () { yes.disabled = false; } );
		} ); }
	}
	function viewFavGroups() {
		if ( ! fav.loaded ) { favLoad( function () { if ( location.hash === '#links/groups' ) { viewFavGroups(); } } ); return; }
		if ( ! fav.gdraft ) { fav.gdraft = fav.groups.map( function ( g ) { return { from: g, name: g }; } ); }
		var gd = fav.gdraft, n = gd.length;
		root.innerHTML = arrangeHead( '#links', __( 'Edit groups', 'stubli' ) ) + '<main class="a-main" id="main"><section class="a-card"><p class="muted" style="margin-top:0">' + __( 'Rename a group, or change the order of the headings on your Favourites tab. Removing a group keeps its favourites; they move to the top, without a group.', 'stubli' ) + '</p>' +
			'<ol class="a-lk">' + gd.map( function ( g, i ) {
				return '<li><div class="a-lk-fields"><label class="sr" for="a-fg-' + i + '">' + _f( __( 'Name of group %s', 'stubli' ), i + 1 ) + '</label><input id="a-fg-' + i + '" class="a-field" maxlength="30" value="' + esc( g.name ) + '" data-fg="' + i + '"></div>' +
					'<div class="a-lk-btns a-lk-row"><button type="button" class="a-icon-btn" data-fg-move="' + i + '" data-dir="-1"' + ( i === 0 ? ' disabled' : '' ) + ' aria-label="' + esc( _f( __( 'Move %s up', 'stubli' ), g.name ) ) + '">' + icon( 'up', 18 ) + '</button><button type="button" class="a-icon-btn" data-fg-move="' + i + '" data-dir="1"' + ( i === n - 1 ? ' disabled' : '' ) + ' aria-label="' + esc( _f( __( 'Move %s down', 'stubli' ), g.name ) ) + '">' + icon( 'down', 18 ) + '</button><button type="button" class="a-icon-btn" data-fg-rm="' + i + '" aria-label="' + esc( _f( __( 'Remove the group %s', 'stubli' ), g.name ) ) + '">' + icon( 'x', 18 ) + '</button></div></li>';
			} ).join( '' ) + '</ol>' +
			'<div class="a-actions"><button type="button" class="a-btn" data-fg-save>' + __( 'Save', 'stubli' ) + '</button><a class="a-btn quiet" href="#links" data-fg-cancel>' + __( 'Cancel', 'stubli' ) + '</a></div><p class="a-help" aria-live="polite" data-fg-msg></p></section></main>';
		var read = function () { gd.forEach( function ( g, i ) { g.name = $( '[data-fg="' + i + '"]' ).value; } ); };
		$$( '[data-fg-move]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { read(); var i = +b.dataset.fgMove, j = i + ( +b.dataset.dir ), t = gd[ i ]; gd[ i ] = gd[ j ]; gd[ j ] = t; viewFavGroups(); var f = $( '[data-fg-move="' + j + '"][data-dir="' + b.dataset.dir + '"]' ); if ( f && ! f.disabled ) { f.focus(); } } ); } );
		$$( '[data-fg-rm]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { read(); gd.splice( +b.dataset.fgRm, 1 ); viewFavGroups(); } ); } );
		$( '[data-fg-cancel]' ).addEventListener( 'click', function () { fav.gdraft = null; } );
		$( '[data-fg-save]' ).addEventListener( 'click', function ( e ) {
			read();
			var names = gd.map( function ( g ) { return g.name.trim(); } );
			if ( names.some( function ( x ) { return ! x; } ) ) { $( '[data-fg-msg]' ).textContent = __( 'Each group needs a name.', 'stubli' ); return; }
			if ( names.some( function ( x, i ) { return names.indexOf( x ) !== i; } ) ) { $( '[data-fg-msg]' ).textContent = __( 'Two groups can\'t share a name.', 'stubli' ); return; }
			var map = {}; gd.forEach( function ( g ) { map[ g.from ] = g.name.trim(); } );
			var items = fav.items.map( function ( it ) { return { label: it.label, url: it.url, note: it.note, group: it.group && map[ it.group ] !== undefined ? map[ it.group ] : '' }; } );
			// Keep each group's favourites together, in the new order of the groups.
			var order = [ '' ].concat( names );
			items = items.map( function ( it, k ) { return { it: it, k: k }; } ).sort( function ( a, b ) { return order.indexOf( a.it.group ) - order.indexOf( b.it.group ) || a.k - b.k; } ).map( function ( x ) { return x.it; } );
			var b = e.currentTarget; b.disabled = true;
			favSave( items, names, __( 'Groups saved.', 'stubli' ), function () { fav.gdraft = null; location.hash = '#links'; } ).catch( function () { b.disabled = false; } );
		} );
	}

	/* ── Your colour and reading mode, any time after setup ── */
	var lk = { msg: '' };
	function viewLook() {
		if ( ! su.d ) {
			root.innerHTML = arrangeHead( '#more', __( 'Colour and reading mode', 'stubli' ) ) + '<main class="a-main" id="main"><p class="muted" role="status">' + __( 'Loading…', 'stubli' ) + '</p></main>';
			send( 'GET', 'setup', null ).then( function ( d ) { su.d = d; if ( location.hash === '#look' ) { viewLook(); } }, function ( e ) { toast( e.message ); } );
			return;
		}
		var d = su.d, a = accentOf( d.accent ), pm = 'light';
		root.innerHTML = arrangeHead( '#more', __( 'Colour and reading mode', 'stubli' ) ) + '<main class="a-main" id="main">' +
			'<p class="a-label" id="a-lk-col">' + _f( __( 'Your page\'s colour: %s', 'stubli' ), esc( a.name ) ) + '</p><p class="a-help" style="margin:-2px 0 10px">' + __( 'Visitors see it on your page. Your cards about you wear it too, in the app.', 'stubli' ) + '</p>' + swatches( d, 'a-lk-col' ) +
			'<p class="a-label" id="a-lk-mode" style="margin-top:20px">' + __( 'Reading mode', 'stubli' ) + '</p><div class="a-chips" role="radiogroup" aria-labelledby="a-lk-mode">' + [ [ 'light', __( 'Light', 'stubli' ) ], [ 'paper', __( 'Paper', 'stubli' ) ] ].map( function ( m ) {
				return '<button type="button" class="a-chip" role="radio" aria-checked="' + ( d.mode === m[ 0 ] ) + '" data-mode-pick="' + m[ 0 ] + '">' + ( d.mode === m[ 0 ] ? icon( 'check', 16 ) : '' ) + m[ 1 ] + '</button>';
			} ).join( '' ) + '</div><p class="a-help">' + esc( MODE_HINTS[ d.mode ] ) + ' ' + __( 'This is how your page opens for visitors.', 'stubli' ) + '</p>' +
			'<label class="a-check" style="margin-top:26px"><span><strong>' + __( 'Little surprises on special days', 'stubli' ) + '</strong><span class="muted small">' + __( 'On a few days a year, the Stubli logo joins in: confetti at New Year, heart eyes on Valentine\'s Day, a pumpkin at Halloween, fairy lights at Christmas, a Swiss flag on 1 August (on Swiss Stublis) and a cupcake on your Stubli\'s birthday.', 'stubli' ) + '</span></span><input type="checkbox" class="a-switch" role="switch" data-lk-season' + ( d.seasonal ? ' checked' : '' ) + '></label>' +
			'<p class="a-help" aria-live="polite" data-lk-msg>' + esc( lk.msg ) + '</p></main>';
		lk.msg = '';
		var save = function ( change, focusSel ) {
			send( 'POST', 'setup', change ).then( function ( nd ) { su.d = nd; applyLook(); lk.msg = __( 'Saved. Your page uses it now.', 'stubli' ); viewLook(); var f = $( focusSel ); if ( f ) { f.focus(); } }, function ( e ) { toast( e.message ); } );
		};
		var sw = $$( '[data-accent]' );
		sw.forEach( function ( b, i ) {
			b.addEventListener( 'click', function () { save( { accent: b.dataset.accent }, '[data-accent="' + b.dataset.accent + '"]' ); } );
			b.addEventListener( 'keydown', function ( e ) {
				var k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ e.key ];
				if ( k ) { e.preventDefault(); var nb = sw[ ( i + k + sw.length ) % sw.length ]; save( { accent: nb.dataset.accent }, '[data-accent="' + nb.dataset.accent + '"]' ); }
			} );
		} );
		bindAnyColour( save );
		$$( '[data-mode-pick]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { save( { mode: b.dataset.modePick }, '[data-mode-pick="' + b.dataset.modePick + '"]' ); } ); } );
		var ss = $( '[data-lk-season]' );
		if ( ss ) {
			ss.addEventListener( 'change', function () {
				var on = ss.checked;
				send( 'POST', 'setup', { seasonal: on } ).then( function ( nd ) {
					su.d = nd;
					if ( ! on ) { B.logo = null; }
					lk.msg = on ? __( 'Little surprises are on.', 'stubli' ) : __( 'Little surprises are off.', 'stubli' );
					viewLook(); var f = $( '[data-lk-season]' ); if ( f ) { f.focus(); }
				}, function ( e ) { ss.checked = ! on; toast( e.message ); } );
			} );
		}
	}
	function ikey( s ) { return String( s ).toLowerCase().replace( /[^\p{L}\p{N}]+/gu, '' ); }
	function initials( n ) { return String( n || '?' ).trim().split( /\s+/ ).slice( 0, 2 ).map( function ( w ) { return w.charAt( 0 ); } ).join( '' ).toUpperCase(); }
	function setupHead() {
		var n = su.step;
		return '<header class="a-head">' + ( n > 0 ? '<button type="button" class="a-text-btn" data-su-back>' + icon( 'back', 20 ) + ( __( 'Back', 'stubli' ) + '</button>' ) : '<span></span>' ) +
			'<h1>' + _f( __( 'Step %s of 5', 'stubli' ), n + 1 ) + ( '</h1><button type="button" class="a-text-btn" data-su-later>' + __( 'Finish later', 'stubli' ) + '</button></header>' ) +
			'<div class="a-su-progress" role="progressbar" aria-label="' + esc( __( 'Setup', 'stubli' ) ) + '" aria-valuemin="1" aria-valuemax="5" aria-valuenow="' + ( n + 1 ) + '" aria-valuetext="' + esc( _f( __( 'Step %s of 5: %s', 'stubli' ), n + 1, STEPS[ n ] ) ) + '">' +
			STEPS.map( function ( s, i ) { return '<span' + ( i <= n ? ' class="is-on"' : '' ) + '></span>'; } ).join( '' ) + '</div>';
	}
	function setupFoot( label ) {
		return ( su.error ? '<div class="a-notice" role="alert"><p>' + esc( su.error ) + '</p></div>' : '' ) +
			'<div class="a-su-foot"><button type="button" class="a-btn wide" data-su-next' + ( su.busy ? ' disabled' : '' ) + '>' + esc( su.busy ? __( 'Saving…', 'stubli' ) : label ) + '</button></div>';
	}
	function suMove() {
		var st = mv.inState;
		if ( st && st.state === 'done' ) {
			return '<section class="a-su-move">' + moveProgress( st ) + ( '<button type="button" class="a-btn wide" data-su-move-go>' + __( 'Continue', 'stubli' ) + '</button></section>' );
		}
		if ( st && st.state === 'moving' ) { return '<section class="a-su-move">' + moveProgress( st ) + '</section>'; }
		return '<section class="a-su-move"><button type="button" class="a-link" data-su-move-open aria-expanded="' + !! su.moveOpen + ( '">' + __( 'Moving here from another Stubli?', 'stubli' ) + '</button>' ) +
			( su.moveOpen ? ( '<p class="muted">' + __( 'On your old Stubli, open Profile → Settings → Move to another site → Make a move link. Paste it here and everything comes along: photos, journal, guest book, people and settings.', 'stubli' ) + '</p><form class="a-inline" data-su-move style="margin-top:0"><label class="sr" for="a-su-mv">' + __( 'Move link', 'stubli' ) + '</label><input id="a-su-mv" class="a-field" type="text" inputmode="url" autocomplete="off" placeholder="' + esc( __( 'oldsite.com/?stubli_move=…', 'stubli' ) ) + '"><button type="submit" class="a-btn quiet"' ) + ( mv.busy ? ' disabled' : '' ) + ( '>' + __( 'Start', 'stubli' ) + '</button></form>' ) + ( mv.msg ? '<div class="a-notice" role="alert"><p>' + esc( mv.msg ) + '</p></div>' : '' ) : '' ) + '</section>';
	}
	function bindSuMove() {
		var redraw = function () { if ( location.hash === '#setup' ) { renderSetup(); } };
		var op = $( '[data-su-move-open]' ); if ( op ) { op.addEventListener( 'click', function () { su.moveOpen = ! su.moveOpen; renderSetup(); var f = $( '#a-su-mv' ); if ( f ) { f.focus(); } } ); }
		var fm = $( '[data-su-move]' ); if ( fm ) { fm.addEventListener( 'submit', function ( e ) { e.preventDefault(); var v = $( '#a-su-mv' ).value.trim(); if ( v ) { startMove( v, redraw ).catch( function () {} ); } } ); }
		var go = $( '[data-su-move-go]' ); if ( go ) { go.addEventListener( 'click', function () { send( 'GET', 'setup', null ).then( function ( d ) { su.d = d; su.picked = d.interests.map( function ( i ) { return i.name; } ); B.name = /^(your|my)\b/i.test( d.name ) ? '' : d.name.split( /\s+/ )[ 0 ]; applyLook(); setupGo( 4 ); } ); } ); }
	}
	function smileyUrl( sm, c, x ) { return sm.base + c + ( x ? '-' + x : '' ); }
	function smileyData( sm, c, x ) { var svg = sm.own[ c + '-' + x ] || sm.tpl[ x ].split( '__BG__' ).join( sm.colours[ c ] ); return 'data:image/svg+xml,' + encodeURIComponent( svg ); }
	function smileyPicker( d ) {
		var sm = d.smiley; if ( ! sm ) { return ''; }
		var on = ! d.photo;
		return '<details class="a-su-smiley"' + ( d.smileyOpen ? ' open' : '' ) + '><summary>' + ( on ? __( 'Change your smiley', 'stubli' ) : __( 'Use a smiley instead', 'stubli' ) ) + '</summary>' +
			( '<p class="a-label" id="a-su-sc">' + __( 'Colour', 'stubli' ) + '</p><div class="a-su-sc" role="radiogroup" aria-labelledby="a-su-sc">' ) + sm.colours.map( function ( hex, i ) {
				var sel = on && i === sm.c;
				return '<button type="button" role="radio" aria-checked="' + sel + '" aria-label="' + esc( _f( __( 'Colour %s', 'stubli' ), i + 1 ) ) + '" data-sm-c="' + i + '" tabindex="' + ( ( on ? sel : i === 0 ) ? 0 : -1 ) + '"><span style="background:' + hex + '"></span></button>';
			} ).join( '' ) + '</div>' +
			( '<p class="a-label" id="a-su-sx">' + __( 'Something extra', 'stubli' ) + '</p><div class="a-su-sx" role="radiogroup" aria-labelledby="a-su-sx">' ) + sm.extras.map( function ( e, i ) {
				var sel = on && e.key === sm.x;
				return '<button type="button" role="radio" aria-checked="' + sel + '" data-sm-x="' + esc( e.key ) + '" tabindex="' + ( ( on ? sel : i === 0 ) ? 0 : -1 ) + '"><img src="' + esc( smileyData( sm, sm.c, e.key ) ) + '" alt="" width="44" height="44"><small>' + esc( e.label ) + '</small></button>';
			} ).join( '' ) + '</div></details>';
	}
	function pickSmiley( d, c, x, focusSel, redraw ) {
		var sm = d.smiley; sm.c = c; sm.x = x; d.avatar = smileyData( sm, c, x ); d.photo = false; d.smileyOpen = true; d.photoMsg = '';
		redraw(); var f = $( focusSel ); if ( f ) { f.focus(); }
		send( 'POST', 'setup/smiley', { c: c, x: x } ).then( function ( r ) { d.avatar = r.avatar; }, function () { var m = $( '[data-su-photo-msg]' ); if ( m ) { m.textContent = __( 'That didn\'t save. Try again in a moment.', 'stubli' ); } } );
	}
	function bindSmiley( d, redraw ) {
		var det = $( '.a-su-smiley' ); if ( ! det ) { return; }
		det.addEventListener( 'toggle', function () { d.smileyOpen = det.open; } );
		[ [ '[data-sm-c]', 'smC' ], [ '[data-sm-x]', 'smX' ] ].forEach( function ( g ) {
			var bs = $$( g[ 0 ] );
			bs.forEach( function ( b, i ) {
				var pick = function ( el ) {
					if ( el.dataset.smC !== undefined ) { pickSmiley( d, +el.dataset.smC, d.smiley.x, '[data-sm-c="' + el.dataset.smC + '"]', redraw ); } else { pickSmiley( d, d.smiley.c, el.dataset.smX, '[data-sm-x="' + el.dataset.smX + '"]', redraw ); }
				};
				b.addEventListener( 'click', function () { pick( b ); } );
				b.addEventListener( 'keydown', function ( e ) {
					var k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ e.key ]; if ( ! k ) { return; }
					e.preventDefault(); pick( bs[ ( i + k + bs.length ) % bs.length ] );
				} );
			} );
		} );
	}
	function renderSetup() {
		var d = su.d, n = su.step, body = '';
		if ( n === 0 ) {
			body = ( d.hadBlog ? '<section class="a-card" data-su-blog><h2>' + __( 'Your blog looks different now', 'stubli' ) + '</h2><p style="margin:0">' + __( 'Your home page is now your Stubli. Your posts are still at their old addresses, and the comments you already have are still there. New comments come from people\'s own Stubli, so the comment form is gone. Nothing was deleted. If you\'d like your blog back as it was, switch Stubli off under Plugins.', 'stubli' ) + '</p></section>' : '' ) +
				( '<h2 class="a-su-title">' + __( 'Hello! Whose Stubli is this?', 'stubli' ) + '</h2><p class="muted">' + __( 'This is what people see at the top of your page. You can change it any time.', 'stubli' ) + '</p>' ) +
				'<div class="a-su-photo"><label class="a-su-av" for="a-su-file">' + ( d.avatar ? '<img src="' + esc( d.avatar ) + '" alt="' + ( d.photo ? __( 'Your photo', 'stubli' ) : __( 'Your smiley', 'stubli' ) ) + '">' : '<span aria-hidden="true">' + esc( initials( d.name ) ) + '</span>' ) + '</label>' +
				'<div><label class="a-btn quiet" for="a-su-file">' + icon( 'photo', 18 ) + ( d.photo ? __( 'Change photo', 'stubli' ) : __( 'Add a photo', 'stubli' ) ) + '</label><input id="a-su-file" class="a-file" type="file" accept="image/*"><p class="a-help" aria-live="polite" data-su-photo-msg>' + esc( su.photoMsg || ( d.photo ? __( 'A face, a place, anything that feels like you.', 'stubli' ) : __( 'Optional. Until then, this smiley is you. Make it yours below.', 'stubli' ) ) ) + '</p></div></div>' +
				smileyPicker( d ) +
				( '<label class="a-label" for="a-su-name">' + __( 'Your name', 'stubli' ) + '</label><input id="a-su-name" class="a-field" type="text" maxlength="60" autocomplete="name" placeholder="' + esc( __( 'Ana Keller', 'stubli' ) ) + '" value="' ) + esc( d.name ) + ( '" aria-describedby="a-su-name-h"><p class="a-help" id="a-su-name-h">' + __( 'The name people see on your page.', 'stubli' ) + '</p>' ) +
				( '<label class="a-label" for="a-su-bio">' + __( 'One line about you', 'stubli' ) + '</label><textarea id="a-su-bio" class="a-field a-grow" rows="2" maxlength="160" placeholder="' + esc( __( 'Photos from walks around Zurich', 'stubli' ) ) + '">' ) + esc( d.bio ) + '</textarea><p class="a-count" data-su-bio-count>' + d.bio.length + ' / 160</p>' +
				( '<label class="a-label" for="a-su-pro">' + __( 'Pronouns', 'stubli' ) + ' <span class="muted" style="font-weight:400">' + __( '(optional)', 'stubli' ) + '</span></label><input id="a-su-pro" class="a-field" type="text" maxlength="30" value="' ) + esc( d.pronouns ) + '" placeholder="' + esc( __( 'she/her, they/them…', 'stubli' ) ) + '">' +
				setupFoot( __( 'Next', 'stubli' ) ) + suMove();
		} else if ( n === 1 ) {
			var used = {}, all = [];
			d.interests.forEach( function ( i ) { used[ ikey( i.name ) ] = i.count; all.push( i.name ); } );
			// The chips keep their places: ticking one never moves the others under your finger. Your own additions join at the end.
			if ( ! su.chips ) { su.chips = all.slice(); d.ideas.forEach( function ( p ) { if ( su.chips.map( ikey ).indexOf( ikey( p ) ) < 0 ) { su.chips.push( p ); } } ); }
			su.picked.forEach( function ( p ) { if ( su.chips.map( ikey ).indexOf( ikey( p ) ) < 0 ) { su.chips.push( p ); } } );
			all = su.chips.slice();
			body = ( '<h2 class="a-su-title">' + __( 'What do you like to photograph?', 'stubli' ) + '</h2><p class="muted">' + _f( __( 'Each interest becomes a collection tab on your page and a way to sort the people you follow. Pick up to %s. You can add more when you post, and rename them on your Profile.', 'stubli' ), d.max ) ) + '</p>' +
				'<div class="a-chips" role="group" aria-label="' + esc( __( 'Interests', 'stubli' ) ) + '" style="margin-top:16px">' + all.map( function ( p ) {
					var on = su.picked.some( function ( x ) { return ikey( x ) === ikey( p ); } ), has = used[ ikey( p ) ] > 0;
					return '<button type="button" class="a-chip" aria-pressed="' + on + '" data-int="' + esc( p ) + '"' + ( has ? ' aria-describedby="a-su-has"' : '' ) + '>' + ( on ? icon( 'check', 16 ) : '' ) + esc( p ) + '</button>';
				} ).join( '' ) + '</div>' +
				( d.interests.some( function ( i ) { return i.count > 0; } ) ? ( '<p class="a-help" id="a-su-has">' + __( 'Interests that already have photos stay, even if you untick them.', 'stubli' ) + '</p>' ) : '' ) +
				( '<form class="a-inline" data-su-own><label class="sr" for="a-su-own">' + __( 'Add your own interest', 'stubli' ) + '</label><input id="a-su-own" class="a-field" type="text" maxlength="40" placeholder="' + esc( __( 'Add your own', 'stubli' ) ) + '"><button type="submit" class="a-btn quiet">' + __( 'Add', 'stubli' ) + '</button></form>' ) +
				'<p class="a-help" aria-live="polite" data-su-int-msg>' + ( su.picked.length > d.max ? _f( __( '%s chosen', 'stubli' ), su.picked.length ) : _f( __( '%s of %s chosen', 'stubli' ), su.picked.length, d.max ) ) + '</p>' +
				setupFoot( su.picked.length ? __( 'Next', 'stubli' ) : __( 'Skip for now', 'stubli' ) );
		} else if ( n === 2 ) {
			var a = accentOf( d.accent ), pm = d.mode === 'paper' ? 'paper' : 'light';
			var tabs = ( su.picked.length ? su.picked : [ 'Photos' ] ).slice( 0, 3 );
			body = ( '<h2 class="a-su-title">' + __( 'Make it look like you', 'stubli' ) + '</h2><p class="muted">' + __( 'Choose a colour for your page, and how it reads.', 'stubli' ) + '</p>' ) +
				'<div class="a-su-preview" data-mode="' + pm + '" style="--accent:' + ( pm === 'dark' ? a.dark : a.hex ) + ';--accent-ink:' + ( pm === 'dark' ? '#1c1916' : a.ink ) + '" aria-hidden="true">' +
				'<div class="a-su-pv-head"><span class="a-su-pv-av">' + ( d.avatar ? '<img src="' + esc( d.avatar ) + '" alt="">' : '' ) + '</span><span><strong>' + esc( d.name ) + '</strong><small>' + esc( d.bio || __( 'One line about you', 'stubli' ) ) + '</small></span></div>' +
				'<div class="a-su-pv-tabs">' + tabs.map( function ( t, i ) { return '<span' + ( i === 0 ? ' class="is-on"' : '' ) + '>' + esc( t ) + '</span>'; } ).join( '' ) + '</div>' +
				( '<div class="a-su-pv-grid"><span></span><span></span><span></span></div><span class="a-su-pv-btn">' + __( 'Follow', 'stubli' ) + '</span></div>' ) +
				'<p class="a-label" id="a-su-col">' + _f( __( 'Colour: %s', 'stubli' ), esc( a.name ) ) + '</p>' + swatches( d, 'a-su-col' ) +
					( '<p class="a-label" id="a-su-mode">' + __( 'Reading mode', 'stubli' ) + '</p><div class="a-chips" role="radiogroup" aria-labelledby="a-su-mode">' ) + [ [ 'light', __( 'Light', 'stubli' ) ], [ 'paper', __( 'Paper', 'stubli' ) ] ].map( function ( m ) {
					return '<button type="button" class="a-chip" role="radio" aria-checked="' + ( d.mode === m[ 0 ] ) + '" data-mode-pick="' + m[ 0 ] + '">' + ( d.mode === m[ 0 ] ? icon( 'check', 16 ) : '' ) + m[ 1 ] + '</button>';
				} ).join( '' ) + '</div><p class="a-help">' + esc( MODE_HINTS[ d.mode ] ) + '</p>' +
				( '<p class="a-label" id="a-su-cr" style="margin-top:22px">' + __( 'Help friends find Stubli?', 'stubli' ) + '</p><p class="a-help" style="margin:-2px 0 10px">' + __( 'Show one small line on your page, “Made with Stubli · Make your own”, so visitors can see how to get their own. You can change it any time in Settings.', 'stubli' ) + '</p>' ) +
				'<div class="a-chips" role="radiogroup" aria-labelledby="a-su-cr">' + [ [ true, __( 'Yes, show it', 'stubli' ) ], [ false, __( 'Not now', 'stubli' ) ] ].map( function ( c ) {
					var on = d.credit === c[ 0 ];
					return '<button type="button" class="a-chip" role="radio" aria-checked="' + on + '" data-credit-pick="' + ( c[ 0 ] ? 1 : 0 ) + '">' + ( on ? icon( 'check', 16 ) : '' ) + c[ 1 ] + '</button>';
				} ).join( '' ) + '</div>' +
				setupFoot( __( 'Next', 'stubli' ) );
		} else if ( n === 3 ) {
			var opts = [ '' ].concat( su.picked );
			body = ( '<h2 class="a-su-title">' + __( 'Your people', 'stubli' ) + '</h2><p class="muted">' + __( 'Their new photos will be in your Home feed. Nobody is told who else you follow.', 'stubli' ) + '</p>' ) +
				( d.follows.length ? '<ul class="a-su-people">' + d.follows.map( function ( f ) {
					return '<li>' + ( f.avatar ? '<img class="a-av" src="' + esc( f.avatar ) + '" alt="">' : '<span class="a-av a-su-ini" aria-hidden="true">' + esc( initials( f.name || hostOf( f.url ) ) ) + '</span>' ) + '<span class="a-su-who"><strong>' + esc( f.name || hostOf( f.url ) ) + '</strong><small class="muted">' + esc( hostOf( f.url ) ) + '</small>' +
						( su.picked.length ? '<label class="a-su-sel-l" for="a-su-l' + f.id + '">' + __( 'Show under', 'stubli' ) + '</label><select id="a-su-l' + f.id + '" class="a-su-select" data-su-list="' + f.id + '">' + opts.map( function ( o ) { return '<option value="' + esc( o ) + '"' + ( o === f.list ? ' selected' : '' ) + '>' + esc( o || __( 'Just Home', 'stubli' ) ) + '</option>'; } ).join( '' ) + '</select>' : '' ) +
						'</span><span class="a-su-following">' + icon( 'check', 16 ) + ( __( 'Following', 'stubli' ) + '</span></li>' );
				} ).join( '' ) + '</ul>' : ( '<p class="a-su-empty">' + __( 'Nobody yet, and that\'s fine. If a friend sent you an invite link, paste it below and you\'ll follow each other.', 'stubli' ) + '</p>' ) ) +
				( '<label class="a-label" for="a-su-inv">' + __( 'Got an invite link?', 'stubli' ) + '</label><form class="a-inline" data-su-inv style="margin-top:0"><input id="a-su-inv" class="a-field" type="url" inputmode="url" autocomplete="off" placeholder="' + esc( __( 'theirname.com/invite/?t=…', 'stubli' ) ) + '"><button type="submit" class="a-btn quiet">' + __( 'Use link', 'stubli' ) + '</button></form><p class="a-help" aria-live="polite" data-su-inv-msg>' + esc( su.invMsg || '' ) + '</p>' ) +
				( su.sugg && su.sugg.length ? ( '<p class="a-label">' + __( 'People they follow', 'stubli' ) + '</p><ul class="a-su-people">' ) + su.sugg.map( function ( s ) {
					var on = !! su.ticks[ s.url ];
					return '<li><button type="button" class="a-su-row" role="checkbox" aria-checked="' + on + '" data-su-tick="' + esc( s.url ) + '">' + ( s.avatar ? '<img class="a-av" src="' + esc( s.avatar ) + '" alt="">' : '<span class="a-av a-su-ini" aria-hidden="true">' + esc( initials( s.name || hostOf( s.url ) ) ) + '</span>' ) +
						'<span class="a-su-who"><strong>' + esc( s.name || hostOf( s.url ) ) + '</strong><small class="muted">' + _f( __( 'Followed by %s', 'stubli' ), esc( viaText( s.via ) ) ) + '</small></span><span class="a-su-box" aria-hidden="true">' + ( on ? icon( 'check', 18 ) : '' ) + '</span></button></li>';
				} ).join( '' ) + '</ul>' : '' ) +
				( '<p class="a-label">' + __( 'Follow someone by address', 'stubli' ) + '</p>' ) + followForm( 'setup' ) +
				( '<p class="a-label">' + __( 'Invite a friend', 'stubli' ) + '</p><p class="muted" style="margin:0 0 8px">' + __( 'Send them a link. Once they\'ve set up their Stubli, you follow each other. Each link works once, for 30 days.', 'stubli' ) + '</p><div data-invite-out></div><button type="button" class="a-btn quiet" data-invite>' + __( 'Create an invite link', 'stubli' ) + '</button>' ) +
				setupFoot( Object.keys( su.ticks ).some( function ( k ) { return su.ticks[ k ]; } ) ? __( 'Follow and continue', 'stubli' ) : __( 'Next', 'stubli' ) );
		} else {
			var times = [];
			for ( var h = 6; h <= 22; h++ ) { times.push( ( h < 10 ? '0' : '' ) + h + ':00' ); }
			if ( times.indexOf( d.digest ) < 0 ) { times.push( d.digest ); times.sort(); }
			body = ( '<h2 class="a-su-title">' + __( 'You\'re ready', 'stubli' ) + '</h2><p class="muted">' + __( 'A few last choices, then your feed.', 'stubli' ) + '</p>' ) +
				( '<label class="a-label" for="a-su-dig">' + __( 'Your daily summary', 'stubli' ) + '</label><p class="muted" style="margin:0 0 8px">' + __( 'Once a day, at the time you pick, for new posts from your people. Comments and letters from people you follow arrive as they are written. Never one per post.', 'stubli' ) + '</p>' ) +
				'<select id="a-su-dig" class="a-field a-su-select" data-su-dig>' + times.map( function ( t ) { return '<option' + ( t === d.digest ? ' selected' : '' ) + '>' + t + '</option>'; } ).join( '' ) + '</select>' +
				( pushSupported() && ! iosNeedsInstall() ? '<div class="a-actions" style="margin-top:10px">' + ( ds.on ? '<p class="a-ds-status">' + icon( 'check', 16 ) + ( __( 'It will arrive on this phone', 'stubli' ) + '</p>' ) : '<button type="button" class="a-btn quiet" data-su-push' + ( ds.busy ? ' disabled' : '' ) + '>' + ( ds.busy ? __( 'Asking your phone…', 'stubli' ) : __( 'Send it to this phone', 'stubli' ) ) + '</button>' ) + '</div>' : ( '<p class="a-help">' + __( 'You can turn on phone notifications later in Profile → Settings → Notifications.', 'stubli' ) + '</p>' ) ) +
				( ds.msg ? '<p class="a-help" role="status">' + esc( ds.msg ) + '</p>' : '' ) +
				// Email starts ticked for a new Stubli (0.73.0), so nobody leaves setup without one reminder that works.
				( '<label class="a-check"><span><strong>' + __( 'Email me my summary too', 'stubli' ) + '</strong><span class="muted small">' + __( 'At most one a day, and only when something is new.', 'stubli' ) + ( d.address ? ' ' + esc( _f( __( 'To %s.', 'stubli' ), d.address ) ) : '' ) + '</span></span><input type="checkbox" data-su-email' ) + ( d.email !== false ? ' checked' : '' ) + '></label>' +
				( '<p class="a-label">' + __( 'Your site', 'stubli' ) + '</p>' ) +
				( '<label class="a-check"><span><strong>' + __( 'Keep my site out of search engines', 'stubli' ) + '</strong><span class="muted small">' + __( 'Google and others won\'t list it. Friends still find you through Stubli.', 'stubli' ) + '</span></span><input type="checkbox" data-su-hidden' ) + ( d.hidden ? ' checked' : '' ) + '></label>' +
				( '<label class="a-check"><span><strong>' + __( 'Ask AI crawlers to stay away', 'stubli' ) + '</strong><span class="muted small">' + __( 'A request that respectable bots honour.', 'stubli' ) + '</span></span><input type="checkbox" data-su-ai' ) + ( d.block_ai ? ' checked' : '' ) + '></label>' +
				'<p class="a-help">' + ( d.helper === 'active' ? __( 'Stubli also turns on comments, so replies from friends\' sites can arrive.', 'stubli' ) : __( 'Stubli also turns on comments and adds the free Webmention plugin from WordPress.org, so replies from friends\' sites can arrive.', 'stubli' ) ) + ( ' ' + __( 'You can change all of this later in Settings → Stubli.', 'stubli' ) + '</p>' ) +
				( su.helperFail ? '<div class="a-notice" role="alert"><p>' + esc( su.helperFail ) + ' <a href="' + esc( d.manual ) + ( '">' + __( 'Add Webmention in Plugins', 'stubli' ) + '</a></p></div>' ) : '' ) +
				( d.hello ? '' : '<label class="a-check"><span><strong>' + __( 'Say hello to Celestine', 'stubli' ) + '</strong><span class="muted small">' + __( 'Sends your site\'s address to stubli.app so Celestine knows you\'ve joined. Nothing else, and only this once.', 'stubli' ) + '</span></span><input type="checkbox" data-su-hello' + ( su.hello ? ' checked' : '' ) + '></label>' ) +
				( '<p class="a-label" id="a-su-news">' + __( 'Get news from Stubli?', 'stubli' ) + '</p><p class="a-help" style="margin:-2px 0 10px">' + __( 'A short note now and then about new features and safety updates. Your Stubli checks stubli.app once a day and sends nothing about you or your visitors.', 'stubli' ) + '</p>' ) +
				'<div class="a-chips" role="radiogroup" aria-labelledby="a-su-news">' + [ [ true, __( 'Yes, get news', 'stubli' ) ], [ false, __( 'Not now', 'stubli' ) ] ].map( function ( c ) {
					var on = d.news === c[ 0 ];
					return '<button type="button" class="a-chip" role="radio" aria-checked="' + on + '" data-news-pick="' + ( c[ 0 ] ? 1 : 0 ) + '">' + ( on ? icon( 'check', 16 ) : '' ) + c[ 1 ] + '</button>';
				} ).join( '' ) + '</div>' +
				( '<p class="a-label" id="a-su-counts">' + __( 'Help make Stubli better?', 'stubli' ) + '</p><p class="a-help" style="margin:-2px 0 10px">' + esc( COUNTS_SHORT() + ' ' + COUNTS_FOR() ) + '</p>' ) +
				'<div class="a-chips" role="radiogroup" aria-labelledby="a-su-counts">' + [ [ true, __( 'Yes, share counts', 'stubli' ) ], [ false, __( 'Not now', 'stubli' ) ] ].map( function ( c ) {
					var on = d.counts === c[ 0 ];
					return '<button type="button" class="a-chip" role="radio" aria-checked="' + on + '" data-counts-pick="' + ( c[ 0 ] ? 1 : 0 ) + '">' + ( on ? icon( 'check', 16 ) : '' ) + c[ 1 ] + '</button>';
				} ).join( '' ) + '</div>' +
				'<p class="a-su-note">' + _f( __( 'Your first photo can wait. When you\'re ready, tap %s at the bottom.', 'stubli' ), icon( 'plus', 18 ) ) + '</p>' +
				setupFoot( su.helperFail ? __( 'Open my feed anyway', 'stubli' ) : ( su.busy && su.helperBusy ? __( 'Adding Webmention…', 'stubli' ) : ( isStandalone() ? __( 'Open my feed', 'stubli' ) : __( 'Finish', 'stubli' ) ) ) );
		}
		root.innerHTML = setupHead() + '<main class="a-compose a-su" id="main">' + body + '</main>';
		bindSetup();
		var h1 = $( '.a-su-title' ); if ( h1 && su.focus ) { h1.setAttribute( 'tabindex', '-1' ); h1.focus(); su.focus = false; }
	}
	function setupSave( changes ) {
		su.busy = true; su.error = ''; renderSetup();
		return send( 'POST', 'setup', changes ).then( function ( d ) { su.d = d; su.busy = false; return d; }, function ( e ) { su.busy = false; su.error = e.message; renderSetup(); return Promise.reject( e ); } );
	}
	function setupGo( n ) { su.step = n; su.error = ''; su.focus = true; window.scrollTo( 0, 0 ); renderSetup(); if ( n === 3 && ! su.sugg ) { loadSugg(); } }
	function loadSugg() {
		su.sugg = [];
		send( 'GET', 'discover', null ).then( function ( r ) { su.sugg = ( r && r.suggestions || r || [] ).slice( 0, 6 ); if ( su.step === 3 && location.hash === '#setup' ) { renderSetup(); } }, function () {} );
	}
	function bindSetup() {
		var d = su.d, back = $( '[data-su-back]' ), later = $( '[data-su-later]' ), next = $( '[data-su-next]' );
		var bioEl = $( '#a-su-bio' );
		if ( bioEl ) {
			var grow = function () { bioEl.style.height = 'auto'; bioEl.style.height = bioEl.scrollHeight + 'px'; };
			bioEl.addEventListener( 'keydown', function ( e ) { if ( e.key === 'Enter' ) { e.preventDefault(); } } );
			bioEl.addEventListener( 'input', function () { if ( /\n/.test( bioEl.value ) ) { bioEl.value = bioEl.value.replace( /\s*\n+\s*/g, ' ' ); } grow(); } );
			grow();
		}
		if ( back ) { back.addEventListener( 'click', function () { setupGo( su.step - 1 ); } ); }
		later.addEventListener( 'click', function () {
			store.set( 'stubli-setup-later', '1' );
			send( 'POST', 'setup', { step: su.step } ).catch( function () {} );
			location.hash = '#home';
		} );
		if ( su.step === 0 ) {
			bindSuMove();
			var bio = $( '#a-su-bio' ), cnt = $( '[data-su-bio-count]' ), file = $( '#a-su-file' );
			[ 'a-su-name', 'a-su-bio', 'a-su-pro' ].forEach( function ( id ) {
				$( '#' + id ).addEventListener( 'input', function ( e ) { d[ { 'a-su-name': 'name', 'a-su-bio': 'bio', 'a-su-pro': 'pronouns' }[ id ] ] = e.target.value; if ( su.error && id === 'a-su-name' && e.target.value.trim() ) { su.error = ''; var nt = $( '.a-su .a-notice' ); if ( nt ) { nt.remove(); } } } );
			} );
			bio.addEventListener( 'input', function () { cnt.textContent = bio.value.length + ' / 160'; } );
			bindSmiley( d, renderSetup );
			file.addEventListener( 'change', function () {
				var f = file.files && file.files[ 0 ], m = $( '[data-su-photo-msg]' );
				if ( ! f ) { return; }
				m.textContent = __( 'Uploading…', 'stubli' );
				squareAvatar( f ).then( function ( blob ) {
					var fd = new FormData(); fd.append( 'photo', blob, 'profile.jpg' );
					return send( 'POST', 'setup/photo', fd );
				} ).then( function ( r ) { d.avatar = r.avatar; d.photo = true; d.smileyOpen = false; su.photoMsg = __( 'Lovely. That\'s your photo now.', 'stubli' ); renderSetup(); },
					function ( e ) { m.textContent = ( e && e.message ) || __( 'That photo couldn\'t be read. Try another one.', 'stubli' ); } );
			} );
			next.addEventListener( 'click', function () {
				if ( ! d.name.trim() ) { su.error = __( 'Add the name people should see.', 'stubli' ); renderSetup(); $( '#a-su-name' ).focus(); return; }
				setupSave( { name: d.name, bio: d.bio, pronouns: d.pronouns, step: 1 } ).then( function () { B.name = /^(your|my)\b/i.test( d.name.trim() ) ? '' : d.name.trim().split( /\s+/ )[ 0 ]; setupGo( 1 ); } );
			} );
		} else if ( su.step === 1 ) {
			var msg = $( '[data-su-int-msg]' );
			$$( '[data-int]' ).forEach( function ( b ) {
				b.addEventListener( 'click', function () {
					var v = b.dataset.int, i = su.picked.map( ikey ).indexOf( ikey( v ) );
					if ( i > -1 ) { su.picked.splice( i, 1 ); } else if ( su.picked.length >= d.max ) { msg.textContent = _f( __( 'That\'s %s already. Untick one to choose another.', 'stubli' ), su.picked.length ); return; } else { su.picked.push( v ); }
					renderSetup(); var again = $( '[data-int="' + v.replace( /"/g, '\\"' ) + '"]' ); if ( again ) { again.focus(); }
				} );
			} );
			$( '[data-su-own]' ).addEventListener( 'submit', function ( e ) {
				e.preventDefault();
				var inp = $( '#a-su-own' ), v = inp.value.trim().replace( /\s+/g, ' ' );
				if ( ! v ) { inp.focus(); return; }
				if ( su.picked.length >= d.max ) { msg.textContent = _f( __( 'That\'s %s already. Untick one to add another.', 'stubli' ), su.picked.length ); return; }
				if ( ! su.picked.some( function ( x ) { return ikey( x ) === ikey( v ); } ) ) { su.picked.push( v ); }
				renderSetup(); $( '#a-su-own' ).focus();
			} );
			next.addEventListener( 'click', function () {
				setupSave( { interests: su.picked, step: 2 } ).then( function ( r ) { su.picked = r.interests.map( function ( i ) { return i.name; } ); B.collections = su.picked.slice(); setupGo( 2 ); } );
			} );
		} else if ( su.step === 2 ) {
			var sw = $$( '[data-accent]' );
			sw.forEach( function ( b, i ) {
				b.addEventListener( 'click', function () { d.accent = b.dataset.accent; renderSetup(); $( '[data-accent="' + d.accent + '"]' ).focus(); } );
				b.addEventListener( 'keydown', function ( e ) {
					var k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ e.key ];
					if ( ! k ) { return; }
					e.preventDefault(); var nb = sw[ ( i + k + sw.length ) % sw.length ]; d.accent = nb.dataset.accent; renderSetup(); $( '[data-accent="' + d.accent + '"]' ).focus();
				} );
			} );
			// Any colour is saved straight away, so the site can make it readable before the preview shows it.
			bindAnyColour( function ( change ) {
				send( 'POST', 'setup', change ).then( function ( nd ) { d.accents = nd.accents; d.accent = 'custom'; renderSetup(); var f = $( '.a-any' ); if ( f ) { f.focus(); } }, function ( e ) { toast( e.message ); } );
			} );
			$$( '[data-mode-pick]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { d.mode = b.dataset.modePick; renderSetup(); $( '[data-mode-pick="' + d.mode + '"]' ).focus(); } ); } );
			$$( '[data-credit-pick]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { d.credit = b.dataset.creditPick === '1'; renderSetup(); $( '[data-credit-pick="' + b.dataset.creditPick + '"]' ).focus(); } ); } );
			next.addEventListener( 'click', function () {
				var c = { accent: d.accent, mode: d.mode, step: 3 };
				if ( d.credit === true || d.credit === false ) { c.credit = d.credit; } // No answer: stays off.
				setupSave( c ).then( function () { applyLook(); setupGo( 3 ); } );
			} );
		} else if ( su.step === 3 ) {
			bindFollow(); bindInvite();
			$$( '[data-su-list]' ).forEach( function ( s ) {
				s.addEventListener( 'change', function () {
					var id = +s.dataset.suList;
					send( 'PATCH', 'follows/' + id, { list_name: s.value } ).then( function () { d.follows.forEach( function ( f ) { if ( f.id === id ) { f.list = s.value; } } ); feed.loaded = false; }, function () {} );
				} );
			} );
			$$( '[data-su-tick]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { var u = b.dataset.suTick; su.ticks[ u ] = ! su.ticks[ u ]; renderSetup(); $( '[data-su-tick="' + u + '"]' ).focus(); } ); } );
			$( '[data-su-inv]' ).addEventListener( 'submit', function ( e ) {
				e.preventDefault();
				var inp = $( '#a-su-inv' ), m = $( '[data-su-inv-msg]' ), btn = e.target.querySelector( 'button' ), v = inp.value.trim();
				if ( ! v ) { inp.focus(); return; }
				if ( ! /^https?:\/\//i.test( v ) ) { v = 'https://' + v; }
				btn.disabled = true; btn.textContent = __( 'Using…', 'stubli' ); m.textContent = '';
				send( 'POST', 'setup/invite', { link: v } ).then( function ( r ) {
					d.follows = r.follows; feed.loaded = false; su.sugg = null; loadSugg();
					var who = r.result && r.result.name || __( 'them', 'stubli' );
					su.invMsg = r.result && r.result.followed_back ? _f( __( 'You and %s now follow each other.', 'stubli' ), who ) : _f( __( 'You\'re following %s. They\'ll follow you back once their site hears from yours.', 'stubli' ), who );
					renderSetup(); var mm = $( '[data-su-inv-msg]' ); if ( mm ) { mm.textContent = su.invMsg; }
				}, function ( er ) { btn.disabled = false; btn.textContent = __( 'Use link', 'stubli' ); m.textContent = er.message; } );
			} );
			// The invite you came with is used once, by itself.
			var pend = store.get( 'stubli-pending-invite' );
			if ( pend && ! su.invTried ) {
				su.invTried = true; store.del( 'stubli-pending-invite' );
				$( '#a-su-inv' ).value = pend;
				var pf = $( '[data-su-inv]' );
				if ( pf.requestSubmit ) { pf.requestSubmit(); } else { pf.dispatchEvent( new Event( 'submit', { cancelable: true } ) ); }
			}
			next.addEventListener( 'click', function () {
				var urls = Object.keys( su.ticks ).filter( function ( k ) { return su.ticks[ k ]; } );
				su.busy = true; renderSetup();
				urls.reduce( function ( p, u ) { return p.then( function () { return send( 'POST', 'follows', { url: u } ).catch( function () {} ); } ); }, Promise.resolve() ).then( function () {
					if ( urls.length ) { feed.loaded = false; su.ticks = {}; su.sugg = null; }
					return setupSave( { step: 4 } );
				} ).then( function () { setupGo( 4 ); }, function () {} );
			} );
		} else {
			var dig = $( '[data-su-dig]' );
			dig.addEventListener( 'change', function () { d.digest = dig.value; } );
			var sem = $( '[data-su-email]' ); if ( sem ) { sem.addEventListener( 'change', function () { d.email = sem.checked; } ); }
			var hid = $( '[data-su-hidden]' ), ai = $( '[data-su-ai]' );
			hid.addEventListener( 'change', function () { d.hidden = hid.checked; } );
			ai.addEventListener( 'change', function () { d.block_ai = ai.checked; } );
			var hi = $( '[data-su-hello]' ); if ( hi ) { hi.addEventListener( 'change', function () { su.hello = hi.checked; } ); }
			$$( '[data-news-pick]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { d.news = b.dataset.newsPick === '1'; renderSetup(); $( '[data-news-pick="' + b.dataset.newsPick + '"]' ).focus(); } ); } );
			$$( '[data-counts-pick]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { d.counts = b.dataset.countsPick === '1'; renderSetup(); $( '[data-counts-pick="' + b.dataset.countsPick + '"]' ).focus(); } ); } );
			var sp = $( '[data-su-push]' );
			if ( sp ) {
				sp.addEventListener( 'click', function () {
					ds.busy = true; ds.msg = ''; renderSetup();
					enablePush().then( function () { ds.busy = false; ds.msg = ''; renderSetup(); }, function ( e ) { ds.busy = false; ds.msg = ( e && e.message ) || __( 'That didn\'t work. You can try again later in Profile → Settings → Notifications.', 'stubli' ); renderSetup(); } );
				} );
			}
			next.addEventListener( 'click', function () {
				var finish = function () {
					setupSave( { digest: d.digest, digest_email: d.email !== false, hidden: !! d.hidden, block_ai: !! d.block_ai, hello: !! su.hello, news: d.news === true, counts: d.counts === true || d.counts === false ? d.counts : null, done: true } ).then( function ( nd ) { su.helperFail = ''; if ( nd && nd.firstDay ) { B.firstDay = nd.firstDay; } B.setupDone = true; B.countsAsk = d.counts !== true && d.counts !== false; store.del( 'stubli-setup-later' ); feed.loaded = false; location.hash = isStandalone() ? '#home' : '#homescreen'; } );
				};
				if ( d.helper === 'active' || su.helperFail ) { return finish(); }
				// Add the Webmention plugin (from WordPress.org) so comments can travel between sites.
				su.busy = true; su.helperBusy = true; renderSetup();
				send( 'POST', 'setup/webmention', {} ).then( function ( r ) {
					su.busy = false; su.helperBusy = false; d.helper = ( r && r.helper ) || 'active'; finish();
				}, function ( e ) {
					su.busy = false; su.helperBusy = false; su.helperFail = ( e && e.message ) || __( 'Webmention couldn\'t be added just now.', 'stubli' ); renderSetup();
				} );
			} );
		}
	}
	// Cover photo editor: drag to move, zoom, turn a quarter at a time. What's
	// inside the 3:1 frame is what goes on your page.
	function coverEditor() {
		var c = ab.cc;
		return '<div class="a-cc">' +
			'<div class="a-cc-frame" tabindex="0" role="application" aria-label="' + esc( __( 'Cover photo: drag to move it. Arrow keys work too.', 'stubli' ) ) + '"><canvas data-cc-canvas></canvas><span class="a-cc-grid" aria-hidden="true"></span></div>' +
			'<div class="a-cc-tools"><label class="a-cc-zoom">' + icon( 'zoom', 18 ) + '<span class="sr">' + __( 'Zoom', 'stubli' ) + '</span><input type="range" min="1" max="3" step="0.01" value="' + c.zoom + '" data-cc-zoom aria-label="' + esc( __( 'Zoom', 'stubli' ) ) + '"></label>' +
			'<button type="button" class="a-btn quiet" data-cc-rot aria-label="' + esc( __( 'Turn a quarter', 'stubli' ) ) + '">' + icon( 'rotate', 18 ) + __( 'Turn', 'stubli' ) + '</button></div>' +
			'<p class="a-help">' + __( 'Drag the photo to choose what shows. Use the slider to zoom.', 'stubli' ) + '</p>' +
			'<div class="a-actions"><button type="button" class="a-btn" data-cc-use>' + __( 'Use this', 'stubli' ) + '</button><button type="button" class="a-text-btn" data-cc-cancel>' + __( 'Cancel', 'stubli' ) + '</button></div>' +
			'</div>';
	}
	// Where the picture sits: its size at this zoom and turn, and the move kept
	// inside the frame so no empty edge ever shows.
	function coverFit( c, W, H ) {
		var d = dims( c.img ), turned = c.rot % 180 !== 0, iw = turned ? d.h : d.w, ih = turned ? d.w : d.h;
		var s = Math.max( W / iw, H / ih ) * c.zoom, mx = Math.max( 0, ( iw * s - W ) / 2 ), my = Math.max( 0, ( ih * s - H ) / 2 );
		c.x = Math.max( -mx, Math.min( mx, c.x ) ); c.y = Math.max( -my, Math.min( my, c.y ) );
		return { s: s, d: d };
	}
	function coverPaint( c, canvas, W, H, k ) {
		var f = coverFit( c, W, H ), g = canvas.getContext( '2d' );
		g.setTransform( 1, 0, 0, 1, 0, 0 ); g.clearRect( 0, 0, canvas.width, canvas.height );
		g.imageSmoothingQuality = 'high';
		g.translate( ( W / 2 + c.x ) * k, ( H / 2 + c.y ) * k ); g.rotate( c.rot * Math.PI / 180 ); g.scale( f.s * k, f.s * k );
		g.drawImage( c.img, -f.d.w / 2, -f.d.h / 2 );
	}
	function bindCoverEditor() {
		var c = ab.cc; if ( ! c ) { return; }
		var frame = $( '.a-cc-frame' ), cv = $( '[data-cc-canvas]' ), dpr = Math.min( 2, window.devicePixelRatio || 1 );
		var W = frame.clientWidth, H = W / 3;
		cv.width = Math.round( W * dpr ); cv.height = Math.round( H * dpr ); cv.style.width = W + 'px'; cv.style.height = H + 'px';
		var paint = function () { coverPaint( c, cv, W, H, dpr ); };
		paint();
		var drag = null;
		frame.addEventListener( 'pointerdown', function ( e ) { drag = { x: e.clientX, y: e.clientY, cx: c.x, cy: c.y }; frame.setPointerCapture( e.pointerId ); frame.classList.add( 'is-dragging' ); } );
		frame.addEventListener( 'pointermove', function ( e ) { if ( ! drag ) { return; } c.x = drag.cx + e.clientX - drag.x; c.y = drag.cy + e.clientY - drag.y; paint(); } );
		var stop = function () { drag = null; frame.classList.remove( 'is-dragging' ); };
		frame.addEventListener( 'pointerup', stop ); frame.addEventListener( 'pointercancel', stop );
		frame.addEventListener( 'keydown', function ( e ) {
			var step = e.shiftKey ? 30 : 10, k = { ArrowLeft: [ step, 0 ], ArrowRight: [ -step, 0 ], ArrowUp: [ 0, step ], ArrowDown: [ 0, -step ] }[ e.key ];
			if ( k ) { e.preventDefault(); c.x += k[ 0 ]; c.y += k[ 1 ]; paint(); }
		} );
		frame.addEventListener( 'wheel', function ( e ) { e.preventDefault(); c.zoom = Math.max( 1, Math.min( 3, c.zoom - e.deltaY * 0.002 ) ); $( '[data-cc-zoom]' ).value = c.zoom; paint(); }, { passive: false } );
		$( '[data-cc-zoom]' ).addEventListener( 'input', function ( e ) { c.zoom = +e.target.value; paint(); } );
		$( '[data-cc-rot]' ).addEventListener( 'click', function () { c.rot = ( c.rot + 90 ) % 360; c.x = 0; c.y = 0; paint(); } );
		$( '[data-cc-cancel]' ).addEventListener( 'click', function () { if ( c.img.close ) { c.img.close(); } ab.cc = null; ab.ccUse = null; renderAbout(); } );
		// Save at the top uses the open cover too (0.53.3, Celestine 20 Nov: 'Use this' is easy to miss).
		ab.ccUse = function () {
			// As sharp as the photo allows inside the frame, at most 1800 × 600.
			var btn = $( '[data-cc-use]' ), out = document.createElement( 'canvas' ), ow = Math.max( 600, Math.min( 1800, Math.round( W / coverFit( c, W, H ).s ) ) );
			out.width = ow; out.height = Math.round( ow / 3 );
			coverPaint( c, out, W, H, ow / W );
			if ( btn ) { btn.disabled = true; btn.textContent = __( 'Uploading…', 'stubli' ); }
			return toBlob( out, 0.86 ).then( function ( blob ) { var fd = new FormData(); fd.append( 'cover', blob, 'cover-' + Date.now() + '.jpg' ); return send( 'POST', 'setup/cover', fd ); } )
				.then( function ( r ) { if ( c.img.close ) { c.img.close(); } ab.cc = null; ab.ccUse = null; ab.d.cover = r.cover; ab.d.coverSeen = Date.now(); ab.d.coverMsg = __( 'Lovely. It\'s on your page now.', 'stubli' ); me.p = null; return r; },
					function ( err ) { var b = $( '[data-cc-use]' ); if ( b ) { b.disabled = false; b.textContent = __( 'Use this', 'stubli' ); } throw new Error( ( err && err.message ) || __( 'That didn\'t upload. Try again when you\'re ready.', 'stubli' ) ); } );
		};
		$( '[data-cc-use]' ).addEventListener( 'click', function () {
			ab.ccUse().then( function () { renderAbout(); }, function ( err ) { toast( err.message ); } );
		} );
	}
	// Cover photo: the middle of the picture at 3:1, at most 1800 × 600, re-drawn
	// so nothing but the pixels travels (no location details).
	function wideCover( file ) {
		return loadImage( file ).then( function ( img ) {
			var dm = dims( img ), w = dm.w, h = Math.round( dm.w / 3 );
			if ( h > dm.h ) { h = dm.h; w = Math.round( dm.h * 3 ); }
			var ow = Math.min( 1800, w ), oh = Math.round( ow / 3 );
			var c = draw( img, ( dm.w - w ) / 2, ( dm.h - h ) / 2, w, h, ow, oh );
			if ( img.close ) { img.close(); }
			return toBlob( c, 0.86 );
		} );
	}
	function squareAvatar( file ) {
		return loadImage( file ).then( function ( img ) {
			var dm = dims( img ), s = Math.min( dm.w, dm.h ), out = Math.min( 512, s );
			var c = draw( img, ( dm.w - s ) / 2, ( dm.h - s ) / 2, s, s, out, out );
			if ( img.close ) { img.close(); }
			return toBlob( c, 0.88 );
		} );
	}
	function setupCard() {
		if ( B.setupDone ) { return ''; }
		var n = ( su.d && su.d.step ) || 0;
		return ( '<section class="a-card"><h2>' + __( 'Finish setting up', 'stubli' ) + '</h2><p class="muted">' ) + ( n ? _f( __( 'You\'re on step %s of 5.', 'stubli' ), n + 1 ) + ' ' : '' ) + ( __( 'Your name, interests, colour and people. About three minutes, whenever suits you.', 'stubli' ) + '</p><a class="a-btn" href="#setup">' + __( 'Continue setup', 'stubli' ) + '</a></section>' );
	}

	/* ── Composer step 1: choose and crop ── */
	function seg( active ) {
		return '<div class="a-seg" role="group" aria-label="' + esc( __( 'What to post', 'stubli' ) ) + '"><button type="button" data-go="#new" aria-pressed="' + ( active === 'photo' ) + ( '">' + __( 'Photo', 'stubli' ) + '</button><button type="button" data-go="#journal" aria-pressed="' ) + ( active === 'journal' ) + ( '">' + __( 'Journal', 'stubli' ) + '</button></div>' );
	}
	function viewPick() {
		var p = post, cur = p.photos[ p.current ];
		var ratioLabel = { portrait: __( 'Portrait', 'stubli' ), tall: __( 'Tall', 'stubli' ), square: __( 'Square', 'stubli' ), landscape: __( 'Landscape', 'stubli' ) };
		root.innerHTML = ( '<header class="a-head"><button type="button" class="a-text-btn" data-cancel>' + __( 'Cancel', 'stubli' ) + '</button>' ) + seg( 'photo' ) +
			'<button type="button" class="a-btn" data-next' + ( p.photos.length ? '' : ' disabled' ) + ( '>' + __( 'Next', 'stubli' ) + '</button></header>' ) +
			( '<main class="a-compose" id="main"><h1 class="sr">' + __( 'New photo post', 'stubli' ) + '</h1>' ) +
			'<div class="a-preview">' + ( p.loading ? ( '<p class="muted" role="status">' + __( 'Opening your video…', 'stubli' ) + '</p>' ) : cur ? ( cur.video && cur.plain ? '<div class="a-preview-frame" style="aspect-ratio:' + ( cur.w / cur.h ) + '"><img src="' + cur.thumb + '" alt="' + esc( _f( __( 'Video %s, %s', 'stubli' ), p.current + 1, fmtDur( cur.duration ) ) ) + ( '"></div><p class="a-help">' + __( 'This browser can\'t preview this video, but it shares fine.', 'stubli' ) + '</p>' ) : cur.video ? '<div class="a-preview-frame" style="aspect-ratio:' + ( cur.w / cur.h ) + '"><video src="' + cur.src + '" poster="' + cur.thumb + '" controls playsinline preload="metadata" aria-label="' + esc( _f( __( 'Preview of video %s', 'stubli' ), p.current + 1 ) ) + '"></video></div>' : '<div class="a-preview-frame" style="aspect-ratio:' + RATIOS[ p.ratio ] + '"><img src="' + cur.thumb + '" alt="' + esc( _f( __( 'Preview of photo %s', 'stubli' ), p.current + 1 ) ) + '"></div>' ) :
				( ( B.videoTypes || [] ).length ?
					'<div class="a-preview-empty"><p>' + _f( __( 'Choose up to %s photos or videos for one post. Videos can be up to a minute.', 'stubli' ), B.maxPhotos ) + '</p><label class="a-btn">' + icon( 'photo', 18 ) + ( __( 'Choose photos or videos', 'stubli' ) + '<input class="a-file" type="file" accept="' + pickAccept() + '" multiple data-files></label></div>' ) :
					'<div class="a-preview-empty"><p>' + _f( __( 'Choose up to %s photos for one post.', 'stubli' ), B.maxPhotos ) + '</p><label class="a-btn">' + icon( 'photo', 18 ) + ( __( 'Choose photos', 'stubli' ) + '<input class="a-file" type="file" accept="' + pickAccept() + '" multiple data-files></label><p class="a-help" data-novideo>' ) + esc( B.noVideo || '' ) + '</p></div>' ) ) + '</div>' +
			( p.photos.length ? '<div class="a-ratios" role="group" aria-label="' + esc( __( 'Shape', 'stubli' ) ) + '">' + Object.keys( RATIOS ).map( function ( k ) {
				return '<button type="button" class="a-chip" data-ratio="' + k + '" aria-pressed="' + ( p.ratio === k ) + '">' + icon( k, 16 ) + '<span class="a-shape-t">' + ratioLabel[ k ] + '<small>' + RATIO_TEXT[ k ] + '</small></span>' + '</button>';
			} ).join( '' ) + '</div>' : '' ) +
			( p.photos.some( function ( x ) { return x.video; } ) ? ( '<p class="a-help" style="margin:-8px 0 12px">' + __( 'The shape applies to photos. Videos keep their own shape.', 'stubli' ) + '</p>' ) : '' ) +
			( '<div class="a-row"><h2 class="a-label">' + __( 'Your photos', 'stubli' ) + '</h2><span class="muted small" aria-live="polite">' ) + ( p.photos.length ? _f( __( '%s selected · up to %s', 'stubli' ), p.photos.length, B.maxPhotos ) : _f( __( 'up to %s', 'stubli' ), B.maxPhotos ) ) + '</span></div>' +
			'<div class="a-thumbs">' + p.photos.map( function ( ph, i ) {
				return '<div style="position:relative"><button type="button" class="a-thumb' + ( i === p.current ? ' is-current' : '' ) + '" data-pick="' + i + '" aria-label="' + esc( ph.video ? _f( __( 'Show video %s', 'stubli' ), i + 1 ) : _f( __( 'Show photo %s', 'stubli' ), i + 1 ) ) + '"><img src="' + ph.thumb + '" alt="">' + ( ph.video ? '<span class="a-vid-dur" aria-hidden="true">' + icon( 'play', 12 ) + fmtDur( ph.duration ) + '</span>' : '' ) + '<span class="a-order" aria-hidden="true">' + ( i + 1 ) + '</span></button>' +
					'<button type="button" class="a-remove" data-remove="' + i + '" aria-label="' + esc( ph.video ? _f( __( 'Remove video %s', 'stubli' ), i + 1 ) : _f( __( 'Remove photo %s', 'stubli' ), i + 1 ) ) + '">' + icon( 'x', 16 ) + '</button></div>';
			} ).join( '' ) +
			( p.photos.length < B.maxPhotos ? '<label class="a-thumb a-add">' + icon( 'plus', 24 ) + '<span>' + ( p.photos.length ? __( 'Add more', 'stubli' ) : _x( 'Choose', 'button', 'stubli' ) ) + '</span><input class="a-file" type="file" accept="' + pickAccept() + '" multiple data-files></label>' : '' ) +
			'</div>' + ( p.error ? '<div class="a-notice" role="alert"><p>' + esc( p.error ) + '</p></div>' : '' ) +
			'<p class="a-lock">' + icon( 'lock', 14 ) + ( __( 'Location details are removed from your photos and videos before they\'re shared.', 'stubli' ) + '</p></main>' );
		p.error = '';
		bindCommon();
		$$( '[data-files]' ).forEach( function ( inp ) { inp.addEventListener( 'change', function () { addFiles( inp.files ); } ); } );
		$$( '[data-ratio]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { p.ratio = b.dataset.ratio; viewPick(); } ); } );
		$$( '[data-pick]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { p.current = +b.dataset.pick; viewPick(); } ); } );
		$$( '[data-remove]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				var i = +b.dataset.remove; URL.revokeObjectURL( p.photos[ i ].thumb ); if ( p.photos[ i ].src ) { URL.revokeObjectURL( p.photos[ i ].src ); } p.photos.splice( i, 1 );
				p.current = Math.max( 0, Math.min( p.current, p.photos.length - 1 ) ); viewPick();
			} );
		} );
		var next = $( '[data-next]' );
		next.addEventListener( 'click', function () { if ( p.photos.length ) { location.hash = '#new/details'; } } );
	}
	// Read chosen files into photo entries (thumbnail, or video details), leaving out
	// what can't be used and saying why. Used by the composer and the post editor.
	function prepFiles( files, onVideo ) {
		var bad = 0, notes = [];
		// Videos the host can't take are left out before anything is read or written.
		if ( files.some( function ( f ) { return isVideo( f ) && ! canVideo( videoType( f ) ); } ) ) {
			files = files.filter( function ( f ) { return ! isVideo( f ) || canVideo( videoType( f ) ); } );
			notes.push( B.noVideo || '' );
		}
		if ( onVideo && files.some( isVideo ) ) { onVideo(); }
		return Promise.all( files.map( function ( f ) {
			if ( isVideo( f ) ) {
				if ( B.maxUpload && f.size > B.maxUpload ) { notes.push( _f( __( 'This video is %s, and your host accepts up to %s per file. Try a shorter clip.', 'stubli' ), fmtMB( f.size ), fmtMB( B.maxUpload ) ) ); return null; }
				return videoInfo( f ).catch( function () { return videoInfoFromFile( f ); } ).then( function ( v ) {
					if ( v.duration > MAX_VIDEO + 0.5 ) { URL.revokeObjectURL( v.url ); URL.revokeObjectURL( v.thumb ); notes.push( _f( __( 'This video is %s long. Videos can be up to a minute; trim it in your phone\'s Photos app, then choose it again.', 'stubli' ), fmtDur( v.duration ) ) ); return null; }
					return { file: f, thumb: v.thumb, alt: '', video: true, src: v.url, duration: v.duration, poster: v.poster, w: v.w, h: v.h };
				}, function () { notes.push( __( 'That video couldn\'t be opened here. Try an MP4 or MOV from your phone\'s camera.', 'stubli' ) ); return null; } );
			}
			return makeThumb( f ).then( function ( t ) { return { file: f, thumb: t, alt: '' }; }, function () { bad++; return null; } );
		} ) ).then( function ( got ) {
			if ( bad ) { notes.push( ( bad === 1 ? __( 'One photo couldn\'t be opened. Try a JPEG or PNG, or pick it again.', 'stubli' ) : _f( __( '%s photos couldn\'t be opened. Try a JPEG or PNG, or pick it again.', 'stubli' ), bad ) ) ); }
			return { got: got.filter( Boolean ), notes: notes };
		} );
	}
	function addFiles( list ) {
		var p = post, files = Array.prototype.slice.call( list || [] ), room = B.maxPhotos - p.photos.length;
		if ( files.length > room ) { p.error = _f( __( 'A post holds up to %s photos, so only the first %s were added.', 'stubli' ), B.maxPhotos, room ); files = files.slice( 0, room ); }
		prepFiles( files, function () { p.loading = true; viewPick(); } ).then( function ( r ) {
			p.loading = false;
			r.got.forEach( function ( g ) { p.photos.push( g ); } );
			if ( r.notes.length ) { p.error = ( p.error ? p.error + ' ' : '' ) + r.notes.join( ' ' ); }
			p.current = Math.max( 0, p.photos.length - 1 );
			viewPick();
		} );
	}

	/* ── Composer step 2: words, collection and care ── */
	function viewDetails() {
		var p = post, cols = ( B.collections || [] ).slice();
		if ( p.collection && cols.indexOf( p.collection ) < 0 ) { cols.push( p.collection ); }
		root.innerHTML = '<header class="a-head"><a class="a-text-btn" href="#new" aria-label="' + esc( __( 'Back to photos', 'stubli' ) ) + '">' + icon( 'back', 22 ) + ( '</a><h1>' + __( 'New post', 'stubli' ) + '</h1>' ) +
			'<button type="button" class="a-btn" data-share' + ( p.busy ? ' disabled' : '' ) + '>' + ( p.busy ? __( 'Sharing…', 'stubli' ) : __( 'Share', 'stubli' ) ) + '</button></header>' +
			'<main class="a-compose" id="main">' +
			'<div class="a-strip">' + p.photos.map( function ( ph, i ) { return '<img src="' + ph.thumb + '" alt="' + ( ph.video ? ( __( 'Video', 'stubli' ) + ' ' ) : ( __( 'Photo', 'stubli' ) + ' ' ) ) + ( i + 1 ) + '" style="aspect-ratio:' + ( ph.video ? ph.w / ph.h : RATIOS[ p.ratio ] ) + ';width:auto;height:80px">'; } ).join( '' ) + '</div>' +
			( '<label class="a-label" for="a-caption">' + __( 'Caption', 'stubli' ) + '</label>' ) +
			'<textarea id="a-caption" class="a-textarea" maxlength="' + B.maxCaption + '" placeholder="' + esc( __( 'Say something about it, or leave it empty.', 'stubli' ) ) + '">' + esc( p.caption ) + '</textarea>' +
			'<p class="a-count" data-count' + ( p.caption.length < B.maxCaption - 200 ? ' hidden' : '' ) + '>' + p.caption.length + ' / ' + B.maxCaption + '</p>' +
			( p.linkOpen ? ( '<div class="a-inline"><label class="sr" for="a-link">' + __( 'Web address', 'stubli' ) + '</label><input id="a-link" class="a-field" type="url" inputmode="url" placeholder="https://…"><button type="button" class="a-btn quiet" data-link-add>' + __( 'Add', 'stubli' ) + '</button></div><p class="a-help">' + __( 'It appears at the end of your caption and people can tap it.', 'stubli' ) + '</p>' ) :
				'<button type="button" class="a-chip" data-link style="margin-top:8px">' + icon( 'link', 16 ) + ( __( 'Add a link', 'stubli' ) + '</button>' ) ) +
			( '<h2 class="a-label" id="a-col-h">' + __( 'Which collection?', 'stubli' ) + '</h2>' ) +
			'<div class="a-chips" role="radiogroup" aria-labelledby="a-col-h">' + ( B.noneOk ? '<button type="button" class="a-chip" role="radio" aria-checked="' + ( ! p.addingCollection && '' === p.collection ) + '" data-col="">' + ( ! p.addingCollection && '' === p.collection ? icon( 'check', 16 ) : '' ) + __( 'None', 'stubli' ) + '</button>' : '' ) + cols.map( function ( c ) {
				var on = ! p.addingCollection && p.collection === c;
				return '<button type="button" class="a-chip" role="radio" aria-checked="' + on + '" data-col="' + esc( c ) + '">' + ( on ? icon( 'check', 16 ) : '' ) + esc( c ) + '</button>';
			} ).join( '' ) + ( cols.length < MAX_TABS || p.addingCollection ? '<button type="button" class="a-chip" role="radio" aria-checked="' + p.addingCollection + '" data-col-new>' + ( p.addingCollection ? icon( 'check', 16 ) : '' ) + __( '+ New', 'stubli' ) + '</button>' : '' ) + '</div>' +
			( cols.length >= MAX_TABS ? '<p class="a-help">' + ( cols.length > MAX_TABS ? _f( __( 'You have %s collections. Your page shows 5 of them as tabs.', 'stubli' ), cols.length ) : __( 'You have 5 collections, the most your page shows as tabs.', 'stubli' ) ) + '</p>' : '' ) +
			( ! p.addingCollection && '' === p.collection && B.noneOk ? '<p class="a-help">' + __( 'It shows in All on your page.', 'stubli' ) + '</p>' : '' ) +
			( p.addingCollection ? ( '<div class="a-inline"><label class="sr" for="a-newcol">' + __( 'New collection name', 'stubli' ) + '</label><input id="a-newcol" class="a-field" maxlength="40" placeholder="' + esc( __( 'e.g. Hikes', 'stubli' ) ) + '" value="' ) + esc( p.newCollection ) + ( '"></div><p class="a-help">' + __( 'Each collection is a folder tab on your page: up to 10 characters, and an emoji counts as one.', 'stubli' ) + '</p>' ) : '' ) +
			( ( p.descOpen || p.photos.some( function ( x ) { return x.alt && x.alt.trim(); } ) ) ? '' : '<button type="button" class="a-btn quiet a-desc-open" data-desc-open aria-expanded="false">' + icon( 'plus', 16 ) + __( 'Add descriptions', 'stubli' ) + ' <span class="muted" style="font-weight:400">' + __( '(optional)', 'stubli' ) + '</span></button><p class="a-help">' + __( 'A few words per photo, read aloud to people who use screen readers. You can add them later too.', 'stubli' ) + '</p>' ) +
			( ( p.descOpen || p.photos.some( function ( x ) { return x.alt && x.alt.trim(); } ) ) ? '<h2 class="a-label">' + ( p.photos.some( function ( x ) { return x.video; } ) ? __( 'Describe what\'s shown for people who can\'t see it', 'stubli' ) : __( 'Describe the photos for people who can\'t see them', 'stubli' ) ) + ' <span class="muted" style="font-weight:400">' + __( '(optional)', 'stubli' ) + '</span></h2>' +
			p.photos.map( function ( ph, i ) {
				return '<div class="a-alt"><img src="' + ph.thumb + '" alt=""><label class="sr" for="a-alt-' + i + '">' + _f( __( 'Description of photo %s', 'stubli' ), i + 1 ) + '</label><input id="a-alt-' + i + '" class="a-field" data-alt="' + i + '" maxlength="300" placeholder="' + ( ph.video ? _f( __( 'Video %s: what happens in it?', 'stubli' ), i + 1 ) : _f( __( 'Photo %s: what\'s in it?', 'stubli' ), i + 1 ) ) + '" value="' + esc( ph.alt ) + '"></div>';
			} ).join( '' ) : '' ) +
			audienceChips( p.audience, 'aud' ) +
			( '<label class="a-check"><span><strong>' + __( 'Add a content note', 'stubli' ) + '</strong><span class="muted small">' + __( 'The photo stays softly blurred until someone chooses to see it.', 'stubli' ) + '</span></span><input type="checkbox" data-note' ) + ( p.note ? ' checked' : '' ) + '></label>' +
			( p.note ? ( '<div class="a-inline"><label class="sr" for="a-note">' + __( 'Content note', 'stubli' ) + '</label><input id="a-note" class="a-field" maxlength="' ) + B.maxNote + '" placeholder="e.g. Flashing lights" value="' + esc( p.noteText ) + '"></div>' : '' ) +
			'<div data-msg aria-live="polite"></div>' +
			'<p class="a-lock">' + icon( 'lock', 14 ) + ( __( 'Location details are removed from your photos and videos before they\'re shared.', 'stubli' ) + '</p></main>' );

		var cap = $( '#a-caption' ), cnt = $( '[data-count]' );
		cap.addEventListener( 'input', function () {
			p.caption = cap.value; cnt.textContent = cap.value.length + ' / ' + B.maxCaption; cnt.hidden = cap.value.length < B.maxCaption - 200;
		} );
		var lk = $( '[data-link]' );
		if ( lk ) { lk.addEventListener( 'click', function () { p.linkOpen = true; viewDetails(); $( '#a-link' ).focus(); } ); }
		var la = $( '[data-link-add]' );
		if ( la ) {
			la.addEventListener( 'click', function () {
				var v = $( '#a-link' ).value.trim();
				if ( v && ! /^https?:\/\//i.test( v ) ) { v = 'https://' + v; }
				if ( v ) { p.caption = ( p.caption ? p.caption.replace( /\s+$/, '' ) + '\n' : '' ) + v; }
				p.linkOpen = false; viewDetails();
			} );
		}
		$$( '[data-col]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { p.collection = b.dataset.col; p.addingCollection = false; viewDetails(); } ); } );
		// '+ New' isn't there once you have 5 collections (0.51.7: without this check, Share did nothing).
		var cn = $( '[data-col-new]' ); if ( cn ) { cn.addEventListener( 'click', function () { p.addingCollection = true; viewDetails(); var n = $( '#a-newcol' ); if ( n ) { n.focus(); } } ); }
		var nc = $( '#a-newcol' );
		if ( nc ) { nc.addEventListener( 'input', function () { var c = chars( nc.value, TAB_CHARS ); if ( c !== nc.value ) { nc.value = c; } p.newCollection = c; } ); }
		$$( '[data-alt]' ).forEach( function ( inp ) { inp.addEventListener( 'input', function () { p.photos[ +inp.dataset.alt ].alt = inp.value; p.altsChecked = false; } ); } );
		var dop = $( '[data-desc-open]' ); if ( dop ) { dop.addEventListener( 'click', function () { p.descOpen = true; viewDetails(); var f = $( '#a-alt-0' ); if ( f ) { f.focus(); } } ); }
		$$( '[data-aud]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { p.audience = b.dataset.aud; viewDetails(); $( '[data-aud="' + p.audience + '"]' ).focus(); } ); } );
		$( '[data-note]' ).addEventListener( 'change', function ( e ) { p.note = e.target.checked; viewDetails(); if ( p.note ) { $( '#a-note' ).focus(); } } );
		var nt = $( '#a-note' );
		if ( nt ) { nt.addEventListener( 'input', function () { p.noteText = nt.value; } ); }
		$( '[data-share]' ).addEventListener( 'click', share );
	}

	function msg( html ) { var m = $( '[data-msg]' ); if ( m ) { m.innerHTML = html; if ( m.scrollIntoView ) { m.scrollIntoView( { block: 'center', behavior: matchMedia( '(prefers-reduced-motion: reduce)' ).matches ? 'auto' : 'smooth' } ); } } }

	function share() {
		var p = post;
		if ( p.busy ) { return; }
		// Descriptions are optional (23 Oct): no stop before sharing.
		if ( p.addingCollection && ! p.newCollection.trim() ) {
			msg( ( '<div class="a-notice calm" role="alert"><p>' + __( 'Give the new collection a name, or pick one of your collections.', 'stubli' ) + '</p></div>' ) );
			$( '#a-newcol' ).focus();
			return;
		}
		if ( p.note && ! p.noteText.trim() ) {
			msg( ( '<div class="a-notice calm" role="alert"><p>' + __( 'Write a few words for the content note, so people know what to expect.', 'stubli' ) + '</p></div>' ) );
			$( '#a-note' ).focus();
			return;
		}
		p.busy = true;
		var btn = $( '[data-share]' ); btn.disabled = true; btn.textContent = __( 'Sharing…', 'stubli' );
		msg( '<div class="a-notice calm"><p>' + ( p.photos.some( function ( x ) { return x.video; } ) ? __( 'Removing location details and preparing…', 'stubli' ) : __( 'Preparing your photos…', 'stubli' ) ) + '</p><div class="a-progress"><span></span></div></div>' );
		var bar = function ( f ) { var s = $( '.a-progress span' ); if ( s ) { s.style.width = Math.round( f * 100 ) + '%'; } };
		var done = 0;
		var total = 0;
		Promise.all( p.photos.map( function ( ph ) {
			var job = ph.video ? stripLocation( ph.file ) : cropped( ph.file, p.ratio );
			return job.then( function ( b ) { done++; total += b.size + ( ph.video ? ph.poster.size : 0 ); bar( 0.3 * done / p.photos.length ); return b; } );
		} ) ).then( function ( blobs ) {
			// One photo at a time (0.51.3): each is a small upload, parked on your site until the post is made, so a
			// 20-photo post is never one huge upload a host can stall (Celestine 11 Nov). A photo that fails on the way
			// is tried once more.
			var tokens = [], t = $( '.a-notice p' ), n = blobs.length;
			if ( B.maxUpload && blobs.some( function ( b ) { return b.size > B.maxUpload; } ) ) { return Promise.reject( { message: _f( __( 'One of these is bigger than your host accepts per file (%s). Share the videos in separate posts, or choose a shorter clip.', 'stubli' ), fmtMB( B.maxUpload ) ) } ); }
			return blobs.reduce( function ( chain, b, i ) {
				return chain.then( function () {
					var ph = p.photos[ i ], fd = new FormData();
					if ( ph.video ) {
						fd.append( 'photo', b, 'video-' + ( i + 1 ) + ( /quicktime/.test( b.type ) || /\.mov$/i.test( ph.file.name ) ? '.mov' : '.mp4' ) );
						fd.append( 'poster', ph.poster, 'video-' + ( i + 1 ) + '-cover.jpg' );
					} else {
						fd.append( 'photo', b, 'photo-' + ( i + 1 ) + '.jpg' );
					}
					if ( t ) { t.textContent = n > 1 ? _f( __( 'Uploading %s of %s…', 'stubli' ), i + 1, n ) : __( 'Uploading…', 'stubli' ); }
					var go = function ( again ) {
						return send( 'POST', 'posts/stage', fd, function ( f ) { bar( 0.3 + 0.65 * ( i + f ) / n ); } ).catch( function ( e ) {
							if ( ! again && ( ! e || ! e.code || e.code === 'offline' || e.code === 'timeout' ) ) { return go( true ); }
							throw e;
						} );
					};
					return go( false ).then( function ( r ) { tokens.push( r.token ); } );
				} );
			}, Promise.resolve() ).then( function () {
				if ( t ) { t.textContent = __( 'Sharing…', 'stubli' ); }
				var col = p.addingCollection ? p.newCollection.trim() : p.collection;
				try { localStorage.setItem( 'stubli-last-coll', col ); } catch ( e ) {}
				var body = { staged: tokens, alts: p.photos.map( function ( ph ) { return ph.alt.trim(); } ), caption: p.caption.trim(), collection: col };
				if ( p.note ) { body.content_note = p.noteText.trim(); }
				if ( p.audience === 'friends' ) { body.audience = 'friends'; }
				return send( 'POST', 'posts', body ).then( function ( res ) { bar( 1 ); return res; } );
			} );
		} ).then( function ( res ) {
			var thumb = p.photos[ 0 ].thumb, col = p.addingCollection ? p.newCollection.trim() : p.collection, aud = p.audience;
			if ( col && B.collections.indexOf( col ) < 0 ) { B.collections.unshift( col ); }
			post = null;
			if ( B.firstDay ) { B.firstDay.photo = true; }
			navDone( [ __( 'Shared', 'stubli' ), aud === 'friends' ? ( col ? _f( __( 'Your friends see it in their Stubli, in %s. It isn\'t on your public page.', 'stubli' ), col ) : __( 'Your friends see it in their Stubli. It isn\'t on your public page.', 'stubli' ) ) : ( col ? _f( __( 'Your post is on your page in %s.', 'stubli' ), col ) : __( 'Your post is on your page.', 'stubli' ) ), res && res.url, __( 'See your post', 'stubli' ), thumb, '#new', __( 'New post', 'stubli' ) ] );
		}, function ( err ) {
			p.busy = false;
			viewDetails();
			msg( '<div class="a-notice" role="alert"><p>' + esc( err && err.message || __( 'Something went wrong. Nothing was shared.', 'stubli' ) ) + ( '</p><p class="small muted">' + __( 'Your photos and words are still here.', 'stubli' ) + '</p></div>' ) );
		} );
	}

	function doneView( title, text, url, urlLabel, thumb, again, againLabel ) {
		// No bar here (0.70.0): Back returns to where the composer was opened, the screen underneath in history.
		var under = nav.h[ tm.idx - 1 ], back = '#' + navKey( undefined !== under && ! COMPOSE.test( under ) ? under : cameFrom );
		root.innerHTML = '<header class="a-head"><a class="a-text-btn" href="' + esc( back ) + '" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + '</a><span></span><span></span></header><main class="a-main" id="main"><div class="a-done">' + ( thumb ? '<img src="' + thumb + '" alt="">' : '<span class="a-tick">' + icon( 'check', 28 ) + '</span>' ) +
			'<h1 class="a-greet" style="margin-top:0">' + esc( title ) + '</h1><p class="muted">' + esc( text ) + '</p><div class="a-actions">' +
			( url ? '<a class="a-btn" href="' + esc( url ) + '">' + esc( urlLabel ) + '</a>' : '' ) + '<a class="a-btn quiet" href="' + again + '">' + esc( againLabel ) + '</a></div></div></main>';
		$( 'h1' ).setAttribute( 'tabindex', '-1' ); $( 'h1' ).focus();
	}

	/* ── Journal ── */
	/* ── Journal: write, edit and delete entries, with simple formatting like Notes ── */
	var JFIG = /<figure\b[^>]*\bdata-photo="(\d{1,2})"[^>]*>[\s\S]*?<\/figure>/g;
	var jed = null, jSel = null, jl = { loaded: false, loading: false, items: [], page: 1, more: false, error: '' };
	function jCollapse( html ) { return String( html || '' ).replace( /\u200b/g, '' ).replace( JFIG, function ( m, n ) { return '<figure data-photo="' + n + '"></figure>'; } ); }
	function jPhoto( j, n ) { return j.photos.filter( function ( p ) { return p.n === +n; } )[ 0 ]; }
	function jFig( j, n ) {
		var ph = jPhoto( j, n );
		if ( ! ph && ! ( j.pending && j.pending[ n ] ) ) { return ''; }
		return '<figure class="a-jfig" data-photo="' + n + '" contenteditable="false">' + ( ph ? '<img src="' + esc( ph.url ) + '" alt="">' : '<span class="a-jfig-wait">' + __( 'Adding a photo…', 'stubli' ) + '</span>' ) + '<span class="a-jfig-n">' + _f( __( 'Photo %s', 'stubli' ), n ) + '</span></figure>';
	}
	function jExpand( j ) { return String( j.html || '' ).replace( JFIG, function ( m, n ) { return jFig( j, n ); } ); }
	function jUsed( html ) { var out = [], m; JFIG.lastIndex = 0; while ( ( m = JFIG.exec( html ) ) ) { out.push( +m[ 1 ] ); } return out; }
	// Drafts from before the formatting editor were plain text with [Photo N] lines.
	function jTextToHtml( text ) {
		return String( text || '' ).split( '\n' ).map( function ( line ) {
			var m = line.trim().match( /^\[Photo (\d{1,2})\]$/i );
			if ( m ) { return '<figure data-photo="' + m[ 1 ] + '"></figure>'; }
			return line.trim() ? '<p>' + esc( line ) + '</p>' : '';
		} ).join( '' );
	}
	function jWhen( iso, withTime ) {
		var d = new Date( iso );
		if ( isNaN( d ) ) { return ''; }
		var lang = document.documentElement.lang || undefined;
		try {
			return withTime ? d.toLocaleString( lang, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' } ) : d.toLocaleDateString( lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } );
		} catch ( e ) { return d.toDateString(); }
	}
	var FMT = [
		{ k: 'h3', label: __( 'Heading', 'stubli' ), html: '<span class="a-fmt-h" aria-hidden="true">H</span>' },
		{ k: 'bold', label: __( 'Bold', 'stubli' ), html: '<b aria-hidden="true">B</b>' },
		{ k: 'italic', label: __( 'Italic', 'stubli' ), html: '<i aria-hidden="true">I</i>' },
		{ k: 'underline', label: __( 'Underline', 'stubli' ), html: '<u aria-hidden="true">U</u>' },
		{ k: 'strikeThrough', label: __( 'Strikethrough', 'stubli' ), html: '<s aria-hidden="true">S</s>' },
		{ k: 'insertUnorderedList', label: __( 'Bulleted list', 'stubli' ), html: icon( 'ul', 20 ) },
		{ k: 'insertOrderedList', label: __( 'Numbered list', 'stubli' ), html: icon( 'ol', 20 ) },
		{ k: 'checklist', label: __( 'Checklist', 'stubli' ), html: icon( 'checklist', 20 ) },
		{ k: 'blockquote', label: __( 'Quote', 'stubli' ), html: icon( 'quote', 20 ) }
	];
	function fmtOn( k ) {
		try {
			if ( k === 'checklist' ) { return !! jListAt( 'ul.checklist' ); }
			if ( k === 'insertUnorderedList' && jListAt( 'ul.checklist' ) ) { return false; }
			if ( k === 'h3' || k === 'blockquote' ) { return String( document.queryCommandValue( 'formatBlock' ) || '' ).toLowerCase().replace( /[<>]/g, '' ) === k; }
			// Quotes and headings look italic or bold already; don't light those buttons for them.
			if ( ( k === 'italic' && fmtOn( 'blockquote' ) ) || ( k === 'bold' && fmtOn( 'h3' ) ) ) { return false; }
			return document.queryCommandState( k );
		} catch ( e ) { return false; }
	}
	function jListAt( sel ) {
		var s = window.getSelection(), n = s && s.rangeCount ? s.getRangeAt( 0 ).startContainer : null;
		if ( n && n.nodeType === 3 ) { n = n.parentNode; }
		var ed = document.getElementById( 'a-jtext' );
		var hit = n && n.closest ? n.closest( sel ) : null;
		return hit && ed && ed.contains( hit ) ? hit : null;
	}
	function fmtState() {
		var ed = document.getElementById( 'a-jtext' );
		if ( ! ed ) { return; }
		var inside = jSel && ed.contains( jSel.startContainer );
		$$( '[data-fmt]' ).forEach( function ( b ) { b.setAttribute( 'aria-pressed', inside && fmtOn( b.dataset.fmt ) ? 'true' : 'false' ); } );
	}
	document.addEventListener( 'selectionchange', function () {
		var ed = document.getElementById( 'a-jtext' ), s = window.getSelection();
		if ( ed && s && s.rangeCount && ed.contains( s.anchorNode ) ) { jSel = s.getRangeAt( 0 ).cloneRange(); fmtState(); }
	} );
	function jRestore( ed ) {
		ed.focus();
		var s = window.getSelection();
		if ( jSel && ed.contains( jSel.startContainer ) ) { s.removeAllRanges(); s.addRange( jSel ); return; }
		var r = document.createRange(); r.selectNodeContents( ed ); r.collapse( false ); s.removeAllRanges(); s.addRange( r );
	}

	// Drafts save themselves to your Stubli a moment after you stop typing.
	function jHasText( j ) { return !! String( j.html || '' ).replace( /<[^>]*>/g, '' ).replace( /&nbsp;|\u200b/g, ' ' ).trim(); }
	function jSavedText( j ) {
		if ( j.saveMsg ) { return j.saveMsg; }
		if ( ! j.savedAt ) { return ''; }
		var t = j.savedAt.toLocaleTimeString( document.documentElement.lang || undefined, { hour: '2-digit', minute: '2-digit' } );
		return _f( __( 'Draft saved %s', 'stubli' ), t );
	}
	function jSaveNote( j, msg ) {
		j.saveMsg = msg || '';
		var el = document.querySelector( '[data-jsaved]' );
		if ( el && el.dataset.for === String( j.id || 'new' ) ) { el.textContent = jSavedText( j ); }
	}
	function jQueue( j ) {
		if ( j.id && ! j.isDraft ) { return; }
		clearTimeout( j.timer );
		j.timer = setTimeout( function () { jAutosave( j ); }, 1500 );
	}
	// Optional: an entry can also sit in one collection on your page, as a tile among the photos (DESIGN §11.5).
	function jCollChoice( j ) {
		if ( j.visibility === 'only_me' ) { return ''; }
		var cols = ( B.collections || [] ).slice();
		if ( j.collection && cols.indexOf( j.collection ) < 0 ) { cols.push( j.collection ); }
		if ( ! cols.length ) { return ''; }
		var chip = function ( val, label ) { var on = ( j.collection || '' ) === val; return '<button type="button" class="a-chip" role="radio" aria-checked="' + on + '" data-jcol="' + esc( val ) + '">' + ( on ? icon( 'check', 16 ) : '' ) + esc( label ) + '</button>'; };
		var hasPhoto = jUsed( j.html ).length > 0;
		return '<h2 class="a-caps" id="a-jcol-h">' + __( 'Also show it in a collection?', 'stubli' ) + ' <span class="muted" style="font-weight:400;text-transform:none">' + __( '(optional)', 'stubli' ) + '</span></h2>' +
			'<div class="a-chips" role="radiogroup" aria-labelledby="a-jcol-h">' + chip( '', __( 'No, just the Journal', 'stubli' ) ) + cols.map( function ( c ) { return chip( c, c ); } ).join( '' ) + '</div>' +
			( j.collection ? ( hasPhoto ? '<h2 class="a-caps" id="a-jtile-h" style="margin-top:14px">' + __( 'Its tile shows', 'stubli' ) + '</h2><div class="a-chips" role="radiogroup" aria-labelledby="a-jtile-h">' +
				[ [ 'photo', __( 'The first photo', 'stubli' ) ], [ 'words', __( 'The words', 'stubli' ) ] ].map( function ( t ) { var on = ( j.tile === 'words' ? 'words' : 'photo' ) === t[ 0 ]; return '<button type="button" class="a-chip" role="radio" aria-checked="' + on + '" data-jtile="' + t[ 0 ] + '">' + ( on ? icon( 'check', 16 ) : '' ) + esc( t[ 1 ] ) + '</button>'; } ).join( '' ) + '</div>' : '' ) +
				'<p class="a-help">' + _f( __( 'It stays in your Journal tab and also shows in %s on your page, on paper, marked Journal.', 'stubli' ), esc( j.collection ) ) + '</p>' : '' );
	}
	function jPayload( j, draft ) {
		var used = jUsed( j.html );
		var out = { title: String( j.title || '' ).trim(), html: j.html, visibility: j.visibility, photos: j.photos.filter( function ( p ) { return used.indexOf( p.n ) > -1; } ).map( function ( p ) { return { n: p.n, id: p.id, caption: String( p.caption || '' ).trim(), alt: String( p.alt || '' ).trim() }; } ) };
		out.collection = j.visibility === 'only_me' ? '' : j.collection || ''; out.tile = j.tile === 'words' ? 'words' : 'photo'; out.topic = +j.topic || 0;
		if ( draft ) { out.draft = true; }
		return out;
	}
	function jAutosave( j ) {
		if ( j.busy || j.published ) { return; }
		if ( j.uploading ) { jQueue( j ); return; }
		if ( ! jHasText( j ) ) { return; }
		if ( j.saving ) { j.again = true; return; }
		var did = j.isDraft ? j.id : j.did;
		j.saving = true; jSaveNote( j, __( 'Saving draft…', 'stubli' ) );
		j.savePromise = ( did ? send( 'POST', 'journal/' + did, jPayload( j, true ) ) : send( 'POST', 'journal', jPayload( j, true ) ) ).then( function ( r ) {
			j.saving = false; j.savedAt = new Date();
			if ( ! j.isDraft ) { j.did = r.id; store.set( 'stubli-journal-did', String( r.id ) ); }
			jlReset(); jSaveNote( j );
			if ( j.again ) { j.again = false; jAutosave( j ); }
		}, function ( e ) {
			j.saving = false;
			if ( e && ( e.code === 'stubli_not_found' || e.code === 'stubli_not_draft' ) && ! j.isDraft && j.did ) { j.did = 0; store.del( 'stubli-journal-did' ); jAutosave( j ); return; }
			jSaveNote( j, e && e.code === 'offline' ? __( 'Offline. Your draft is kept on this phone and saves when you\'re back.', 'stubli' ) : __( 'Couldn\'t save the draft just now. It\'s kept on this phone.', 'stubli' ) );
		} );
	}
	window.addEventListener( 'online', function () { if ( journal && jHasText( journal ) && ! journal.savedAt ) { jAutosave( journal ); } if ( jed && jed.isDraft ) { jAutosave( jed ); } } );

	/* ── Journal topics and pins (0.51.0): organised like the Library. ── */
	function jTopicChoice( j ) {
		var ts = B.jTopics || [];
		if ( ! ts.length ) {
			return '<p class="a-help" style="margin-top:14px"><a href="#journal-topics">' + __( 'Sort your entries by topic', 'stubli' ) + '</a>: ' + __( 'they show as filters at the top of your Journal tab.', 'stubli' ) + '</p>';
		}
		var cur = +j.topic || 0;
		if ( cur && ! ts.some( function ( t ) { return t.id === cur; } ) ) { cur = 0; }
		var chip = function ( id, label ) { var on = cur === id; return '<button type="button" class="a-chip" role="radio" aria-checked="' + on + '" data-jtopic="' + id + '">' + ( on ? icon( 'check', 16 ) : '' ) + esc( label ) + '</button>'; };
		return '<h2 class="a-caps" id="a-jtop-h">' + __( 'Topic', 'stubli' ) + ' <span class="muted" style="font-weight:400;text-transform:none">' + __( '(optional)', 'stubli' ) + '</span></h2>' +
			'<div class="a-chips" role="radiogroup" aria-labelledby="a-jtop-h">' + chip( 0, __( 'None', 'stubli' ) ) + ts.map( function ( t ) { return chip( t.id, t.name ); } ).join( '' ) + '</div>' +
			'<p class="a-help"><a href="#journal-topics">' + __( 'Change your topics', 'stubli' ) + '</a></p>';
	}
	var jt = { list: null, pins: [], entries: null, msg: '', loading: false };
	function viewJournalTopics() {
		var head = '<header class="a-head"><a class="a-text-btn" href="#journals" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + '</a><h1>' + __( 'Topics and pins', 'stubli' ) + '</h1></header>';
		if ( ! jt.list ) {
			if ( ! jt.loading ) {
				jt.loading = true;
				Promise.all( [ send( 'GET', 'journal/topics', null ), send( 'GET', 'journal?page=1', null ) ] ).then( function ( rr ) {
					jt.loading = false; jt.list = rr[ 0 ].topics.map( function ( t ) { return { id: t.id, name: t.name }; } ); jt.pins = rr[ 0 ].pins || [];
					jt.entries = ( Array.isArray( rr[ 1 ] ) ? rr[ 1 ] : [] ).filter( function ( e ) { return e.visibility !== 'only_me'; } );
					if ( location.hash === '#journal-topics' ) { viewJournalTopics(); }
				}, function ( e ) { jt.loading = false; toast( e.message ); } );
			}
			root.innerHTML = head + '<main class="a-main" id="main"><p class="muted" role="status">' + __( 'Loading…', 'stubli' ) + '</p></main>';
			return;
		}
		var max = 5, rows = jt.list.slice();
		root.innerHTML = head + '<main class="a-main" id="main">' +
			'<section class="a-card"><h2>' + __( 'Topics', 'stubli' ) + '</h2>' +
			'<p class="muted" style="margin:4px 0 12px">' + _f( __( 'Up to %s, each a short name or an emoji, like "Recipes" or "🌍". Pick one when you write an entry; they show as filters at the top of your Journal tab.', 'stubli' ), max ) + '</p>' +
			'<ul class="a-jt-list" role="list">' + rows.map( function ( t, i ) {
				return '<li><label class="sr" for="a-jt-' + i + '">' + esc( _f( __( 'Topic %s', 'stubli' ), i + 1 ) ) + '</label><input id="a-jt-' + i + '" class="a-field" maxlength="20" data-jt-name="' + i + '" value="' + esc( t.name ) + '">' +
					'<button type="button" class="a-icon-btn" data-jt-del="' + i + '" aria-label="' + esc( _f( __( 'Remove %s', 'stubli' ), t.name || __( 'this topic', 'stubli' ) ) ) + '">' + icon( 'x', 18 ) + '</button></li>';
			} ).join( '' ) + '</ul>' +
			( rows.length < max ? '<button type="button" class="a-btn quiet" data-jt-add>' + icon( 'plus', 18 ) + __( 'Add a topic', 'stubli' ) + '</button>' : '' ) +
			'<div class="a-actions" style="margin-top:14px"><button type="button" class="a-btn" data-jt-save>' + __( 'Save topics', 'stubli' ) + '</button></div>' +
			'<p class="a-help">' + __( 'Removing a topic doesn\'t delete any entries; they just have no topic.', 'stubli' ) + '</p></section>' +
			'<section class="a-card"><h2>' + __( 'Pin to the top', 'stubli' ) + '</h2>' +
			'<p class="muted" style="margin:4px 0 12px">' + __( 'Tap up to 3 entries to pin them to the top of your Journal tab, in the order you tap them. Tap again to unpin. Everything else stays newest first.', 'stubli' ) + '</p>' +
			( jt.entries.length ? '<ul class="a-jt-pins" role="list">' + jt.entries.map( function ( e ) {
				var p = jt.pins.indexOf( e.id );
				return '<li><button type="button" class="a-jt-pin' + ( p > -1 ? ' is-pinned' : '' ) + '" data-jt-pin="' + e.id + '" aria-pressed="' + ( p > -1 ) + '">' + ( p > -1 ? '<span class="a-pin-n" aria-hidden="true">' + icon( 'pin', 12 ) + ( p + 1 ) + '</span>' : '' ) +
					'<strong>' + esc( e.title || jWhen( e.date ) ) + '</strong><span class="muted">' + esc( e.excerpt || '' ) + '</span></button></li>';
			} ).join( '' ) + '</ul>' : '<p class="muted">' + __( 'Nothing published for Everyone yet.', 'stubli' ) + '</p>' ) + '</section>' +
			'<p class="a-help" aria-live="polite" data-jt-msg>' + esc( jt.msg ) + '</p></main>';
		jt.msg = '';
		var say = function ( t ) { var m = $( '[data-jt-msg]' ); if ( m ) { m.textContent = t; } };
		$$( '[data-jt-name]' ).forEach( function ( inp ) { inp.addEventListener( 'input', function () { jt.list[ +inp.dataset.jtName ].name = inp.value; } ); } );
		$$( '[data-jt-del]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { jt.list.splice( +b.dataset.jtDel, 1 ); viewJournalTopics(); } ); } );
		var add = $( '[data-jt-add]' ); if ( add ) { add.addEventListener( 'click', function () { jt.list.push( { id: 0, name: '' } ); viewJournalTopics(); var f = $( '#a-jt-' + ( jt.list.length - 1 ) ); if ( f ) { f.focus(); } } ); }
		$( '[data-jt-save]' ).addEventListener( 'click', function ( ev ) {
			var btn = ev.currentTarget; btn.disabled = true; say( __( 'Saving…', 'stubli' ) );
			send( 'POST', 'journal/topics', { topics: jt.list.map( function ( t ) { return { id: t.id, name: String( t.name || '' ).trim() }; } ) } ).then( function ( r ) {
				jt.list = r.topics.map( function ( t ) { return { id: t.id, name: t.name }; } ); B.jTopics = r.topics; me.p = null;
				jt.msg = r.topics.length ? __( 'Saved. Your Journal tab shows these as filters once an entry has one.', 'stubli' ) : __( 'Saved. No topics now.', 'stubli' ); viewJournalTopics();
			}, function ( e ) { btn.disabled = false; say( e.message ); } );
		} );
		$$( '[data-jt-pin]' ).forEach( function ( b ) { b.addEventListener( 'click', function () {
			var id = +b.dataset.jtPin, i = jt.pins.indexOf( id ), next = jt.pins.slice();
			if ( i > -1 ) { next.splice( i, 1 ); } else if ( next.length >= 3 ) { say( __( 'That\'s 3 pinned already. Tap one to unpin it first.', 'stubli' ) ); return; } else { next.push( id ); }
			say( __( 'Saving…', 'stubli' ) );
			send( 'POST', 'journal/topics', { pins: next } ).then( function ( r ) { jt.pins = r.pins || []; jt.msg = jt.pins.length ? __( 'Saved. Pinned entries lead your Journal tab.', 'stubli' ) : __( 'Saved. Nothing pinned now.', 'stubli' ); viewJournalTopics(); var f = $( '[data-jt-pin="' + id + '"]' ); if ( f ) { f.focus(); } }, function ( e ) { say( e.message ); } );
		} ); } );
	}
	function viewJournals() {
		if ( ! jl.loaded && ! jl.loading ) {
			jl.loading = true;
			Promise.all( [ send( 'GET', 'journal?page=' + jl.page, null ), jl.page === 1 ? send( 'GET', 'journal?drafts=1', null ) : Promise.resolve( jl.drafts || [] ) ] ).then( function ( rr ) {
				var r = rr[ 0 ]; jl.drafts = Array.isArray( rr[ 1 ] ) ? rr[ 1 ] : [];
				var list = Array.isArray( r ) ? r : [];
				jl.items = jl.page === 1 ? list : jl.items.concat( list ); jl.more = list.length >= 20; jl.loaded = true; jl.loading = false; jl.error = '';
			}, function ( e ) { jl.loading = false; jl.loaded = true; jl.error = e.message; } ).then( function () { if ( location.hash === '#journals' ) { viewJournals(); } } );
		}
		var body;
		if ( ! jl.loaded ) {
			body = '<p class="muted" role="status">' + __( 'Opening your journal…', 'stubli' ) + '</p>';
		} else if ( jl.error && ! jl.items.length ) {
			body = '<div class="a-notice" role="alert"><p>' + esc( jl.error ) + '</p></div>';
		} else if ( ! jl.items.length && ! ( jl.drafts || [] ).length ) {
			body = '<div class="a-empty-you">' + smile() + '<p>' + __( 'No journal entries yet.', 'stubli' ) + '</p><a class="a-btn quiet" href="#journal">' + __( 'Write one', 'stubli' ) + '</a></div>';
		} else {
			var drafts = jl.drafts || [];
			body = ( drafts.length ? '<h2 class="a-caps">' + __( 'Drafts', 'stubli' ) + '</h2><ul class="a-jl a-jl-drafts" role="list">' + drafts.map( function ( e ) {
				return '<li><a href="' + ( e.id === journal.did ? '#journal' : '#journal/' + e.id ) + '"><span class="a-jl-date">' + esc( _f( __( 'Saved %s', 'stubli' ), jWhen( e.saved, true ) ) ) + ( e.visibility === 'only_me' ? ' <span class="a-jl-me">' + icon( 'lock', 12 ) + __( 'Only me', 'stubli' ) + '</span>' : '' ) + '</span>' +
					( e.title ? '<span class="a-jl-t">' + esc( e.title ) + '</span>' : '' ) + '<span class="a-jl-x">' + esc( e.excerpt || __( 'An empty draft', 'stubli' ) ) + '</span></a></li>';
			} ).join( '' ) + '</ul><h2 class="a-caps">' + __( 'Published', 'stubli' ) + '</h2>' : '' ) +
			( jl.items.length ? '' : '<p class="muted">' + __( 'Nothing published yet.', 'stubli' ) + '</p>' ) +
			'<ul class="a-jl" role="list">' + jl.items.map( function ( e ) {
				return '<li><a href="#journal/' + e.id + '"><span class="a-jl-date">' + esc( jWhen( e.date ) ) + ( e.visibility === 'only_me' ? ' <span class="a-jl-me">' + icon( 'lock', 12 ) + __( 'Only me', 'stubli' ) + '</span>' : '' ) + '</span>' +
					( e.title ? '<span class="a-jl-t">' + esc( e.title ) + '</span>' : '' ) + '<span class="a-jl-x">' + esc( e.excerpt || '' ) + '</span>' + ( e.edited ? '<span class="a-jl-ed">' + esc( _f( __( 'Edited %s', 'stubli' ), jWhen( e.edited, true ) ) ) + '</span>' : '' ) + '</a></li>';
			} ).join( '' ) + '</ul>' + ( jl.more ? '<button type="button" class="a-btn quiet wide" data-jl-more style="margin-top:12px">' + __( 'Show more', 'stubli' ) + '</button>' : '' );
		}
		root.innerHTML = '<header class="a-head"><a class="a-text-btn" href="#you" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + '</a><h1>' + __( 'Your journal', 'stubli' ) + '</h1><a class="a-btn quiet" href="#journal">' + __( 'New entry', 'stubli' ) + '</a></header>' +
			'<main class="a-main" id="main"><p class="muted" style="margin:4px 0 14px">' + __( 'Every entry, including Only-me ones and drafts. Tap one to change or delete it.', 'stubli' ) + ' <a href="#journal-topics">' + __( 'Topics and pins', 'stubli' ) + '</a></p>' + body + '</main>';
		var more = $( '[data-jl-more]' );
		if ( more ) { more.addEventListener( 'click', function () { jl.page++; jl.loaded = false; more.disabled = true; more.textContent = __( 'Loading…', 'stubli' ); viewJournals(); } ); }
	}
	function jlReset() { jl.loaded = false; jl.page = 1; jl.items = []; }

	function viewJournal( id ) {
		id = +id || 0;
		if ( id && id === journal.did ) { goReplace( '#journal' ); return; }
		if ( id ) {
			if ( ! jed || jed.id !== id ) {
				jed = { id: id, loading: true, html: '', photos: [], pending: {}, visibility: 'everyone', tool: '', busy: false, error: '', uploading: 0, sure: false };
				send( 'GET', 'journal/' + id, null ).then( function ( r ) {
					jed.loading = false; jed.title = r.title || ''; jed.serverTitle = jed.title; jed.html = r.html; jed.serverHtml = r.html; jed.photos = r.photos || []; jed.visibility = r.visibility; jed.collection = r.collection || ''; jed.tile = r.tile || 'photo'; jed.topic = r.topic || 0; jed.date = r.date; jed.edited = r.edited; jed.url = r.url; jed.isDraft = !! r.draft; jed.savedAt = r.draft && r.saved ? new Date( r.saved ) : null;
					// Unsaved changes to a published entry, kept on this phone, come back.
					var kept = ! r.draft && store.get( 'stubli-jedit-' + id ), keptT = ! r.draft ? store.get( 'stubli-jedit-t-' + id ) : null;
					if ( kept && kept !== r.html ) { jed.html = kept; jed.restored = true; }
					if ( typeof keptT === 'string' && keptT !== jed.title ) { jed.title = keptT; jed.restored = true; }
				}, function ( e ) { jed.loading = false; jed.fail = e.message; } ).then( function () { if ( location.hash === '#journal/' + id ) { viewJournal( id ); } } );
			}
		} else { jed = null; }
		var j = jed || journal, max = B.maxJournal, editing = !! j.id, pub = editing && ! j.isDraft;
		var head = editing ?
			'<header class="a-head"><a class="a-text-btn" href="#journals" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + '</a><h1>' + ( pub ? __( 'Edit entry', 'stubli' ) : __( 'Draft', 'stubli' ) ) + '</h1>' :
			'<header class="a-head"><button type="button" class="a-text-btn" data-cancel-j>' + __( 'Close', 'stubli' ) + '</button>' + seg( 'journal' );
		if ( j.loading || j.fail ) {
			root.innerHTML = head + '<span></span></header><main class="a-main" id="main">' + ( j.fail ? '<div class="a-notice" role="alert"><p>' + esc( j.fail ) + '</p></div><a class="a-btn quiet" href="#journals">' + __( 'Back to your journal', 'stubli' ) + '</a>' : '<p class="muted" role="status">' + __( 'Opening your entry…', 'stubli' ) + '</p>' ) + '</main>';
			if ( j.fail ) { jed = null; }
			bindCommon(); return;
		}
		// Photos whose place in the text was deleted are dropped.
		var used = jUsed( j.html );
		j.photos = j.photos.filter( function ( p ) { return used.indexOf( p.n ) > -1 || ( j.pending && j.pending[ p.n ] ); } );
		var hasText = function () { return !! String( j.html || '' ).replace( /<[^>]*>/g, '' ).replace( /&nbsp;/g, ' ' ).trim(); };
		root.innerHTML = head +
			'<button type="button" class="a-btn" data-save' + ( hasText() && ! j.busy && ! j.uploading ? '' : ' disabled' ) + '>' + ( j.busy ? ( pub ? __( 'Saving…', 'stubli' ) : __( 'Publishing…', 'stubli' ) ) : ( pub ? __( 'Save', 'stubli' ) : __( 'Publish', 'stubli' ) ) ) + '</button></header>' +
			'<main class="a-compose" id="main"><h1 class="sr">' + ( editing ? __( 'Edit journal entry', 'stubli' ) : __( 'New journal entry', 'stubli' ) ) + '</h1>' +
			'<p class="a-date">' + esc( pub ? jWhen( j.date ) : B.today ) + ( pub && j.edited ? ' · ' + esc( _f( __( 'Edited %s', 'stubli' ), jWhen( j.edited, true ) ) ) : '' ) + ( editing ? '' : ' · <a href="#journals">' + __( 'All your entries', 'stubli' ) + '</a>' ) + '</p>' +
			( j.restored ? '<div class="a-notice calm"><p>' + __( 'Your unsaved changes from before are back. Tap Save to keep them.', 'stubli' ) + '</p><button type="button" class="a-btn quiet" data-jdiscard>' + __( 'Discard them', 'stubli' ) + '</button></div>' : '' ) +
			'<label class="sr" for="a-jtitle">' + __( 'Title (optional)', 'stubli' ) + '</label><input id="a-jtitle" class="a-field a-jtitle" maxlength="120" autocomplete="off" placeholder="' + esc( __( 'Title (optional)', 'stubli' ) ) + '" value="' + esc( j.title || '' ) + '">' +
			'<div class="a-fmt" role="toolbar" aria-label="' + esc( __( 'Formatting', 'stubli' ) ) + '">' + FMT.map( function ( f ) { return '<button type="button" class="a-fmt-b" data-fmt="' + f.k + '" aria-pressed="false" aria-label="' + esc( f.label ) + '" title="' + esc( f.label ) + '">' + f.html + '</button>'; } ).join( '' ) + '</div>' +
			'<div id="a-jtext" class="a-journal-text a-rich" contenteditable="true" role="textbox" aria-multiline="true" aria-label="' + esc( __( 'Journal entry', 'stubli' ) ) + '" data-ph="' + esc( __( 'What happened today?', 'stubli' ) ) + '">' + ( jExpand( j ) || '<p><br></p>' ) + '</div>' +
			( j.tool ? '<div class="a-inline"><label class="sr" for="a-jlink">' + ( j.tool === 'video' ? __( 'YouTube or Vimeo address', 'stubli' ) : __( 'Web address', 'stubli' ) ) + '</label><input id="a-jlink" class="a-field" type="url" inputmode="url" placeholder="' + ( j.tool === 'video' ? __( 'A YouTube or Vimeo link', 'stubli' ) : 'https://…' ) + ( '"><button type="button" class="a-btn quiet" data-jadd>' + __( 'Add', 'stubli' ) + '</button></div>' ) +
				( j.tool === 'video' ? ( '<p class="a-help">' + __( 'It shows as a cover with a play button. Nothing loads from the video site until someone presses play.', 'stubli' ) + '</p>' ) : '' ) : '' ) +
			'<div class="a-tools"><label class="a-tool" aria-label="' + esc( __( 'Add a photo', 'stubli' ) ) + '" title="' + esc( __( 'Add a photo', 'stubli' ) ) + '">' + icon( 'photo', 20 ) + '<input class="a-file" type="file" accept="image/*" multiple data-jphoto></label><button type="button" class="a-tool" data-tool="video" aria-label="' + esc( __( 'Add a video link', 'stubli' ) ) + '">' + icon( 'video', 20 ) + '</button><button type="button" class="a-tool" data-tool="link" aria-label="' + esc( __( 'Add a link', 'stubli' ) ) + '">' + icon( 'link', 20 ) + '</button>' +
			'<span class="a-count"><span data-jsaved data-for="' + ( j.id || 'new' ) + '">' + esc( pub ? '' : jSavedText( j ) ) + '</span> <span data-jcount></span></span></div>' +
			( j.uploading ? '<div class="a-notice calm" aria-live="polite"><p>' + ( j.uploading === 1 ? __( 'Adding a photo…', 'stubli' ) : _f( __( 'Adding %s photos…', 'stubli' ), j.uploading ) ) + '</p></div>' : '' ) +
			( j.photos.length ? ( '<h2 class="a-caps">' + __( 'Photos in this entry', 'stubli' ) + '</h2><p class="a-help" style="margin:-4px 0 10px">' + __( 'Each photo sits where you put it in your text. Use the arrows to move it up or down.', 'stubli' ) + '</p>' ) + j.photos.map( function ( ph ) {
				return '<div class="a-jphoto"><img src="' + esc( ph.url ) + '" alt=""><div class="a-jphoto-fields"><div class="a-jphoto-top"><strong>' + _f( __( 'Photo %s', 'stubli' ), ph.n ) + '</strong><span><button type="button" class="a-icon-btn" data-jmove="' + ph.n + ':-1" aria-label="' + esc( _f( __( 'Move photo %s up', 'stubli' ), ph.n ) ) + '">' + icon( 'up', 18 ) + '</button><button type="button" class="a-icon-btn" data-jmove="' + ph.n + ':1" aria-label="' + esc( _f( __( 'Move photo %s down', 'stubli' ), ph.n ) ) + '">' + icon( 'down', 18 ) + '</button></span></div>' +
					'<label class="a-label a-jlabel" for="a-jcap-' + ph.n + ( '">' + __( 'Caption', 'stubli' ) + ' <span class="muted" style="font-weight:400">' + __( '(shown under the photo)', 'stubli' ) + '</span></label><input id="a-jcap-' ) + ph.n + '" class="a-field" maxlength="300" data-jcap="' + ph.n + '" value="' + esc( ph.caption ) + '">' +
					'<label class="a-label a-jlabel" for="a-jalt-' + ph.n + ( '">' + __( 'Description', 'stubli' ) + ' <span class="muted" style="font-weight:400">' + __( '(optional, for people who can\'t see it)', 'stubli' ) + '</span></label><input id="a-jalt-' ) + ph.n + '" class="a-field" maxlength="300" data-jalt="' + ph.n + '" value="' + esc( ph.alt ) + '">' +
					'<button type="button" class="a-text-btn a-jremove" data-jremove="' + ph.n + '">' + _f( __( 'Remove photo %s', 'stubli' ), ph.n ) + '</button></div></div>';
			} ).join( '' ) : '' ) +
			( '<h2 class="a-caps" id="a-vis-h">' + __( 'Who can see this', 'stubli' ) + '</h2><div class="a-vis" role="radiogroup" aria-labelledby="a-vis-h">' ) +
			'<button type="button" role="radio" aria-checked="' + ( j.visibility === 'everyone' ) + '" data-vis="everyone"><strong>' + ( j.visibility === 'everyone' ? '✓ ' : '' ) + ( __( 'Everyone', 'stubli' ) + '</strong><span>' + __( 'In your Journal tab', 'stubli' ) + '</span></button>' ) +
			'<button type="button" role="radio" aria-checked="' + ( j.visibility === 'only_me' ) + '" data-vis="only_me"><strong>' + ( j.visibility === 'only_me' ? '✓ ' : '' ) + ( __( 'Only me', 'stubli' ) + '</strong><span>' + __( 'A private note', 'stubli' ) + '</span></button></div>' ) +
			jTopicChoice( j ) +
			jCollChoice( j ) +
			'<div data-msg aria-live="polite">' + ( j.error ? '<div class="a-notice" role="alert"><p>' + esc( j.error ) + '</p></div>' : '' ) + '</div>' +
			( j.visibility === 'only_me' && j.photos.length ? ( '<p class="a-help" style="margin-top:14px">' + __( 'Photos in an Only-me entry aren\'t shown anywhere, but anyone who has a photo\'s exact web address could open it.', 'stubli' ) + '</p>' ) : '' ) +
			( pub ? '<p class="a-help" style="margin-top:14px">' + __( 'Saving keeps the original date and adds an "Edited" time under it. The earlier version is kept, privately, in WordPress. Until you save, your changes are kept on this phone.', 'stubli' ) + '</p>' :
				'<p class="a-help" style="margin-top:14px">' + __( 'Your draft saves itself to your Stubli as you write, so you can carry on from any device. Only you can see drafts. Publishing dates the entry today. Journal entries never appear in anyone\'s feed.', 'stubli' ) + '</p>' ) +
			( editing ? '<section class="a-card a-ed-del">' + ( j.sure ?
					'<p><strong>' + ( pub ? __( 'Delete this entry?', 'stubli' ) : __( 'Delete this draft?', 'stubli' ) ) + '</strong> ' + ( pub ? __( 'It leaves your Journal tab. You can undo right after.', 'stubli' ) : __( 'Nobody has seen it. You can undo right after.', 'stubli' ) ) + '</p><div class="a-actions"><button type="button" class="a-btn a-danger" data-jdel-yes>' + ( pub ? __( 'Delete entry', 'stubli' ) : __( 'Delete draft', 'stubli' ) ) + '</button><button type="button" class="a-btn quiet" data-jdel-no>' + __( 'Keep it', 'stubli' ) + '</button></div>' :
					'<button type="button" class="a-text-btn a-danger-text" data-jdel>' + ( pub ? __( 'Delete entry…', 'stubli' ) : __( 'Delete draft…', 'stubli' ) ) + '</button>' ) + '</section>' : '' ) +
			'</main>';
		j.error = '';
		bindCommon();
		var ed = $( '#a-jtext' ), c = $( '[data-jcount]' ), save = $( '[data-save]' );
		var tt = $( '#a-jtitle' );
		tt.addEventListener( 'input', function () {
			j.title = tt.value;
			if ( ! editing ) { saveJournalDraft(); }
			if ( pub ) { store.set( 'stubli-jedit-t-' + j.id, j.title ); } else { jQueue( j ); }
		} );
		tt.addEventListener( 'keydown', function ( e ) { if ( e.key === 'Enter' ) { e.preventDefault(); ed.focus(); } } );
		try { document.execCommand( 'defaultParagraphSeparator', false, 'p' ); } catch ( e ) {}
		var count = function () {
			var n = ( ed.textContent || '' ).length;
			c.textContent = n + ' / ' + max;
			c.classList.toggle( 'is-over', n > max );
			ed.classList.toggle( 'is-empty', ! ( ed.textContent || '' ).trim() && ! ed.querySelector( 'figure' ) );
		};
		// Browsers sometimes put a list or quote inside a paragraph; lift it out, keeping the caret.
		var tidy = function () {
			var wrapped = Array.prototype.filter.call( ed.children, function ( el ) { return el.tagName === 'P' && el.querySelector( ':scope > ul, :scope > ol, :scope > blockquote, :scope > h3, :scope > p' ); } );
			if ( ! wrapped.length ) { return; }
			var s = window.getSelection(), r = s.rangeCount ? s.getRangeAt( 0 ) : null, sc = r && r.startContainer, so = r ? r.startOffset : 0;
			wrapped.forEach( function ( el ) { while ( el.firstChild ) { ed.insertBefore( el.firstChild, el ); } ed.removeChild( el ); } );
			if ( sc && ed.contains( sc ) ) { var nr = document.createRange(); nr.setStart( sc, Math.min( so, sc.nodeType === 3 ? sc.length : sc.childNodes.length ) ); nr.collapse( true ); s.removeAllRanges(); s.addRange( nr ); }
		};
		var sync = function () {
			tidy();
			j.html = jCollapse( ed.innerHTML );
			if ( ! editing ) { saveJournalDraft(); }
			if ( pub ) { store.set( 'stubli-jedit-' + j.id, j.html ); } else { jQueue( j ); }
			save.disabled = ! hasText() || j.uploading > 0 || j.busy;
			count();
		};
		count();
		// Checklists, like Notes: a list whose items you tick off.
		var toggleChecklist = function () {
			var on = jListAt( 'ul.checklist' );
			if ( on ) { on.classList.remove( 'checklist' ); document.execCommand( 'insertUnorderedList', false, null ); return; }
			var ul = jListAt( 'ul' );
			if ( ! ul ) { document.execCommand( 'insertUnorderedList', false, null ); tidy(); ul = jListAt( 'ul' ); }
			if ( ul ) { ul.className = 'checklist'; }
		};
		// Turning underline or strikethrough off at the end of the text: some browsers keep
		// going, so step the caret just outside the styled words first.
		var inline = function ( k ) {
			var tag = { underline: 'u', strikeThrough: 's,strike' }[ k ], sel = window.getSelection();
			if ( tag && sel.rangeCount && sel.isCollapsed ) {
				var at = sel.anchorNode, el = at && ( at.nodeType === 3 ? at.parentNode : at ).closest( tag );
				if ( el && ed.contains( el ) ) {
					var end = document.createRange(); end.selectNodeContents( el ); end.collapse( false );
					if ( sel.getRangeAt( 0 ).compareBoundaryPoints( Range.END_TO_END, end ) >= 0 || ( at.nodeType === 3 && sel.anchorOffset === at.length && ! at.nextSibling ) ) {
						var gap = document.createTextNode( '\u200b' ); el.parentNode.insertBefore( gap, el.nextSibling );
						var r = document.createRange(); r.setStart( gap, 1 ); r.collapse( true ); sel.removeAllRanges(); sel.addRange( r );
						return;
					}
				}
			}
			document.execCommand( k, false, null );
		};
		var tick = function ( li ) {
			if ( li.getAttribute( 'data-checked' ) === 'true' ) { li.removeAttribute( 'data-checked' ); } else { li.setAttribute( 'data-checked', 'true' ); }
			sync();
		};
		ed.addEventListener( 'click', function ( e ) {
			var li = e.target.closest && e.target.closest( 'ul.checklist > li' );
			if ( li && e.clientX - li.getBoundingClientRect().left < 30 ) { e.preventDefault(); tick( li ); }
		} );
		ed.addEventListener( 'input', function ( e ) {
			// A new line in a checklist starts unticked.
			if ( e.inputType === 'insertParagraph' ) { var nl = jListAt( 'ul.checklist > li' ); if ( nl && ! ( nl.textContent || '' ).trim() ) { nl.removeAttribute( 'data-checked' ); } }
			// Like Notes: "- " starts a bulleted list, "1. " a numbered one, "# " a heading, "> " a quote.
			if ( e.inputType === 'insertText' && e.data === ' ' ) {
				var s = window.getSelection(), node = s.anchorNode;
				if ( node && node.nodeType === 3 && ! node.previousSibling ) {
					var before = node.textContent.slice( 0, s.anchorOffset ).replace( / /g, ' ' ), block = node.parentNode;
					var inList = block.closest && block.closest( 'li' );
					var cmd = /^\[ ?\] $/.test( before ) ? [ 'checklist' ] : /^[-*•] $/.test( before ) ? [ 'insertUnorderedList' ] : /^1[.)] $/.test( before ) ? [ 'insertOrderedList' ] : /^# $/.test( before ) ? [ 'formatBlock', '<h3>' ] : /^> $/.test( before ) ? [ 'formatBlock', '<blockquote>' ] : null;
					if ( cmd && ! inList ) {
						// Select the typed "- " and delete it the normal way, so the caret stays on this line.
						var r = document.createRange(); r.setStart( node, 0 ); r.setEnd( node, before.length ); s.removeAllRanges(); s.addRange( r );
						document.execCommand( 'delete', false, null );
						if ( cmd[ 0 ] === 'checklist' ) { toggleChecklist(); } else { document.execCommand( cmd[ 0 ], false, cmd[ 1 ] || null ); }
					}
				}
			}
			sync();
		} );
		// Pasted text comes in plain, so the entry keeps your own simple formatting.
		ed.addEventListener( 'paste', function ( e ) {
			var t = ( e.clipboardData || window.clipboardData );
			if ( ! t ) { return; }
			e.preventDefault();
			document.execCommand( 'insertText', false, t.getData( 'text/plain' ) );
		} );
		ed.addEventListener( 'keydown', function ( e ) {
			if ( ( e.metaKey || e.ctrlKey ) && ! e.altKey ) {
				var k = { b: 'bold', i: 'italic', u: 'underline' }[ String( e.key ).toLowerCase() ];
				if ( k ) { e.preventDefault(); inline( k ); sync(); fmtState(); }
				if ( e.key === 'Enter' ) { var cl = jListAt( 'ul.checklist > li' ); if ( cl ) { e.preventDefault(); tick( cl ); } }
			}
		} );
		$$( '[data-fmt]' ).forEach( function ( b ) {
			var go = function () {
				jRestore( ed );
				var k = b.dataset.fmt;
				if ( k === 'checklist' ) { toggleChecklist(); } else if ( k === 'h3' || k === 'blockquote' ) { document.execCommand( 'formatBlock', false, fmtOn( k ) ? '<p>' : '<' + k + '>' ); } else { inline( k ); }
				var s = window.getSelection(); if ( s.rangeCount ) { jSel = s.getRangeAt( 0 ).cloneRange(); }
				sync(); fmtState();
			};
			// Keep the keyboard and the selection while tapping a button.
			b.addEventListener( 'pointerdown', function ( e ) { e.preventDefault(); go(); } );
			b.addEventListener( 'click', function ( e ) { if ( e.detail === 0 ) { go(); } } );
		} );
		var rerender = function () { viewJournal( j.id ); };
		var jp = $( '[data-jphoto]' );
		jp.addEventListener( 'change', function () {
			var files = Array.prototype.slice.call( jp.files || [] ).slice( 0, 10 );
			if ( ! files.length ) { return; }
			j.pending = j.pending || {};
			var top = function ( n ) { while ( n && n.parentNode !== ed ) { n = n.parentNode; } return n && n.parentNode === ed ? n : null; };
			var at = jSel && ed.contains( jSel.startContainer ) ? top( jSel.startContainer ) : null;
			var nums = files.map( function () {
				var n = Math.max.apply( null, [ 0 ].concat( j.photos.map( function ( p ) { return p.n; } ), Object.keys( j.pending ).map( Number ), jUsed( jCollapse( ed.innerHTML ) ) ) ) + 1;
				j.pending[ n ] = true;
				var holder = document.createElement( 'div' ); holder.innerHTML = jFig( j, n ); var fig = holder.firstChild;
				if ( at && ! ( at.textContent || '' ).trim() && at.tagName === 'P' ) { ed.replaceChild( fig, at ); } else if ( at ) { at.parentNode.insertBefore( fig, at.nextSibling ); } else { ed.appendChild( fig ); }
				if ( ! fig.nextSibling ) { var p = document.createElement( 'p' ); p.innerHTML = '<br>'; ed.appendChild( p ); }
				at = fig;
				return n;
			} );
			sync();
			j.uploading += files.length; rerender();
			files.reduce( function ( chain, f, i ) {
				return chain.then( function () {
					var n = nums[ i ];
					return resized( f ).then( function ( blob ) {
						var fd = new FormData(); fd.append( 'photo', blob, 'journal.jpg' );
						return send( 'POST', 'journal/photos', fd );
					} ).then( function ( r ) {
						j.photos.push( { n: n, id: r.id, url: r.url, caption: '', alt: '' } );
					}, function ( e ) {
						j.error = ( e && e.message ) || __( 'A photo couldn\'t be added. Try again.', 'stubli' );
						j.html = String( j.html ).replace( new RegExp( '<figure data-photo="' + n + '"></figure>' ), '' );
					} ).then( function () {
						delete j.pending[ n ]; j.uploading--;
						if ( ! editing ) { saveJournalDraft(); }
						if ( pub ) { store.set( 'stubli-jedit-' + j.id, j.html ); } else { jQueue( j ); }
						if ( location.hash === ( editing ? '#journal/' + j.id : '#journal' ) ) { rerender(); }
					} );
				} );
			}, Promise.resolve() );
		} );
		$$( '[data-jcap]' ).forEach( function ( inp ) { inp.addEventListener( 'input', function () { var p = jPhoto( j, inp.dataset.jcap ); if ( p ) { p.caption = inp.value; if ( ! editing ) { saveJournalDraft(); } jQueue( j ); } } ); } );
		$$( '[data-jalt]' ).forEach( function ( inp ) { inp.addEventListener( 'input', function () { var p = jPhoto( j, inp.dataset.jalt ); if ( p ) { p.alt = inp.value; if ( ! editing ) { saveJournalDraft(); } jQueue( j ); } } ); } );
		$$( '[data-jremove]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				var n = +b.dataset.jremove;
				j.photos = j.photos.filter( function ( x ) { return x.n !== n; } );
				j.html = String( j.html ).replace( '<figure data-photo="' + n + '"></figure>', '' );
				if ( ! editing ) { saveJournalDraft(); }
				jQueue( j ); rerender();
			} );
		} );
		$$( '[data-jmove]' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				var parts = b.dataset.jmove.split( ':' ), n = parts[ 0 ], dir = +parts[ 1 ];
				var box = document.createElement( 'div' ); box.innerHTML = j.html;
				var fig = box.querySelector( 'figure[data-photo="' + n + '"]' );
				if ( ! fig ) { return; }
				while ( fig.parentNode !== box ) { fig.parentNode.parentNode.insertBefore( fig, fig.parentNode.nextSibling ); }
				var other = dir < 0 ? fig.previousElementSibling : fig.nextElementSibling;
				if ( other ) { if ( dir < 0 ) { box.insertBefore( fig, other ); } else { box.insertBefore( fig, other.nextSibling ); } }
				j.html = box.innerHTML;
				if ( ! editing ) { saveJournalDraft(); }
				jQueue( j ); rerender();
				var again = $( '[data-jmove="' + b.dataset.jmove + '"]' ); if ( again ) { again.focus(); }
			} );
		} );
		$$( '[data-tool]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { j.tool = j.tool === b.dataset.tool ? '' : b.dataset.tool; rerender(); var f = $( '#a-jlink' ); if ( f ) { f.focus(); } } ); } );
		var add = $( '[data-jadd]' );
		if ( add ) {
			add.addEventListener( 'click', function () {
				var v = $( '#a-jlink' ).value.trim();
				if ( v && ! /^https?:\/\//i.test( v ) ) { v = 'https://' + v; }
				if ( v ) { j.html = String( j.html || '' ) + '<p>' + esc( v ) + '</p>'; if ( ! editing ) { saveJournalDraft(); } }
				j.tool = ''; rerender();
			} );
		}
		$$( '[data-vis]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { j.visibility = b.dataset.vis; if ( ! editing ) { store.set( 'stubli-journal-vis', j.visibility ); } jQueue( j ); rerender(); } ); } );
		$$( '[data-jtopic]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { j.topic = +b.dataset.jtopic; if ( ! editing ) { store.set( 'stubli-journal-topic', String( j.topic ) ); } jQueue( j ); rerender(); } ); } );
		$$( '[data-jcol]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { j.collection = b.dataset.jcol; if ( ! editing ) { store.set( 'stubli-journal-coll', j.collection ); } jQueue( j ); rerender(); } ); } );
		$$( '[data-jtile]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { j.tile = b.dataset.jtile; if ( ! editing ) { store.set( 'stubli-journal-tile', j.tile ); } jQueue( j ); rerender(); } ); } );
		var dis = $( '[data-jdiscard]' );
		if ( dis ) { dis.addEventListener( 'click', function () { j.html = j.serverHtml; j.title = j.serverTitle || ''; j.restored = false; store.del( 'stubli-jedit-' + j.id ); store.del( 'stubli-jedit-t-' + j.id ); rerender(); } ); }
		var del = $( '[data-jdel]' ); if ( del ) { del.addEventListener( 'click', function () { j.sure = true; rerender(); $( '[data-jdel-no]' ).focus(); } ); }
		var no = $( '[data-jdel-no]' ); if ( no ) { no.addEventListener( 'click', function () { j.sure = false; rerender(); $( '[data-jdel]' ).focus(); } ); }
		var yes = $( '[data-jdel-yes]' );
		if ( yes ) {
			yes.addEventListener( 'click', function () {
				var eid = j.id; yes.disabled = true; yes.textContent = __( 'Deleting…', 'stubli' );
				var wasDraft = j.isDraft;
				clearTimeout( j.timer ); j.published = true;
				send( 'DELETE', 'journal/' + eid, null ).then( function () {
					store.del( 'stubli-jedit-' + eid );
					jed = null; jlReset(); navExit( /^journal(\/\d+)?$/, '#journals' );
					toast( wasDraft ? __( 'Draft deleted.', 'stubli' ) : __( 'Entry deleted.', 'stubli' ), function () {
						send( 'POST', 'journal/' + eid + '/restore', {} ).then( function () { jlReset(); if ( location.hash === '#journals' ) { viewJournals(); } toast( __( 'It\'s back in your journal.', 'stubli' ) ); }, function ( e ) { toast( e.message ); } );
					} );
				}, function ( e ) { j.error = e.message; j.sure = false; rerender(); } );
			} );
		}
		save.addEventListener( 'click', function () {
			sync();
			if ( ! hasText() || j.busy ) { return; }
			clearTimeout( j.timer );
			j.busy = true; save.disabled = true; save.textContent = pub ? __( 'Saving…', 'stubli' ) : __( 'Publishing…', 'stubli' );
			// Let a draft save that's on its way finish first, so nothing is doubled.
			( j.savePromise || Promise.resolve() ).catch( function () {} ).then( function () {
				var target = pub || j.isDraft ? j.id : j.did;
				return send( 'POST', target ? 'journal/' + target : 'journal', jPayload( j, false ) );
			} ).then( function () {
				jlReset();
				if ( pub ) { mine.loaded = false; store.del( 'stubli-jedit-' + j.id ); store.del( 'stubli-jedit-t-' + j.id ); jed = null; navExit( /^journal\/\d+$/, '#journals' ); toast( __( 'Saved. It shows when you edited it.', 'stubli' ) ); return; }
				var priv = j.visibility === 'only_me', inColl = priv ? '' : j.collection || '';
				j.published = true; mine.loaded = false;
				if ( editing ) { jed = null; } else {
					j.html = ''; j.title = ''; j.photos = []; j.collection = ''; j.tile = 'photo'; j.busy = false; j.did = 0; j.savedAt = null; j.saveMsg = ''; j.published = false;
					store.del( 'stubli-journal-html' ); store.del( 'stubli-journal-title' ); store.del( 'stubli-journal-draft' ); store.del( 'stubli-journal-photos' ); store.del( 'stubli-journal-did' ); store.del( 'stubli-journal-coll' ); store.del( 'stubli-journal-tile' ); store.del( 'stubli-journal-topic' );
				}
				navDone( [ priv ? __( 'Saved', 'stubli' ) : __( 'Published', 'stubli' ), priv ? __( 'Only you can see this entry.', 'stubli' ) : inColl ? _f( __( 'Your entry is in your Journal tab and in %s.', 'stubli' ), inColl ) : __( 'Your entry is in your Journal tab.', 'stubli' ), B.journal, __( 'See your journal', 'stubli' ), '', '#journal', __( 'New entry', 'stubli' ) ] );
			}, function ( err ) {
				j.busy = false; j.error = ( err && err.message ) || __( 'Something went wrong. Your entry is still here.', 'stubli' ); rerender();
			} );
		} );
	}

	/* ── Send feedback ── */
	var fb = { kind: 'idea', text: '', address: true, shot: null, busy: false, sent: false, error: '' };
	var FB = {
		idea: { label: __( 'An idea', 'stubli' ), q: __( 'What would make Stubli better?', 'stubli' ), ph: __( 'I wish I could…', 'stubli' ) },
		broken: { label: __( 'Something\'s not working', 'stubli' ), q: __( 'What happened?', 'stubli' ), ph: __( 'I tried to … and then …', 'stubli' ) },
		love: { label: __( 'Kind words', 'stubli' ), q: __( 'What do you like?', 'stubli' ), ph: __( 'I love that…', 'stubli' ) }
	};
	function device() {
		var ua = navigator.userAgent, os = /iPhone/.test( ua ) ? 'iPhone' : /iPad/.test( ua ) ? 'iPad' : /Android/.test( ua ) ? 'Android' : /Mac OS X/.test( ua ) ? 'Mac' : /Windows/.test( ua ) ? 'Windows' : /Linux/.test( ua ) ? 'Linux' : 'Other';
		var br = /Edg\//.test( ua ) ? 'Edge' : /Firefox\//.test( ua ) ? 'Firefox' : /CriOS|Chrome\//.test( ua ) ? 'Chrome' : /Safari\//.test( ua ) ? 'Safari' : 'Browser';
		return os + ' · ' + br + ( isStandalone() ? ' · home-screen app' : '' );
	}
	function viewFeedback() {
		var host = String( B.home || '' ).replace( /^https?:\/\//, '' ).replace( /\/$/, '' );
		if ( fb.sent ) {
			root.innerHTML = '<header class="a-head"><a class="a-text-btn" href="' + cameFrom + '" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + ( '</a><h1>' + __( 'Send feedback', 'stubli' ) + '</h1><span></span></header><main class="a-compose" id="main"><div class="a-done"><span class="a-tick">' ) + icon( 'check', 28 ) + '</span>' +
				( '<h2 tabindex="-1">' + __( 'Thank you', 'stubli' ) ) + ( B.name ? ', ' + esc( B.name ) : '' ) + ( '</h2><p class="muted">' + __( 'Your note is with the Stubli team.', 'stubli' ) ) + ( fb.address ? ( ' ' + __( 'If you asked a question, Celestine will reply.', 'stubli' ) ) : '' ) + '</p>' +
				( '<div class="a-actions"><button type="button" class="a-btn quiet" data-again>' + __( 'Write another', 'stubli' ) + '</button><a class="a-btn quiet" href="#home">' + __( 'Done', 'stubli' ) + '</a></div></div></main>' );
			$( '.a-done h2' ).focus();
			$( '[data-again]' ).addEventListener( 'click', function () { fb.sent = false; fb.text = ''; fb.shot = null; viewFeedback(); } );
			return;
		}
		var k = FB[ fb.kind ];
		root.innerHTML = '<header class="a-head"><a class="a-text-btn" href="' + cameFrom + '" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + ( '</a><h1>' + __( 'Send feedback', 'stubli' ) + '</h1><span></span></header>' ) +
			( '<main class="a-compose" id="main"><p>' + __( 'This goes to the people who make Stubli, not to anyone you follow. Every message is read.', 'stubli' ) + '</p>' ) +
			'<div class="a-chips" role="radiogroup" aria-label="' + esc( __( 'What is it about?', 'stubli' ) ) + '">' + Object.keys( FB ).map( function ( key ) {
				var on = fb.kind === key;
				return '<button type="button" class="a-chip" role="radio" aria-checked="' + on + '" data-kind="' + key + '">' + ( on ? icon( 'check', 16 ) : '' ) + esc( FB[ key ].label ) + '</button>';
			} ).join( '' ) + '</div>' +
			'<label class="a-label" for="a-fb">' + esc( k.q ) + '</label><textarea id="a-fb" class="a-textarea" style="min-height:160px" maxlength="4000" placeholder="' + esc( k.ph ) + '">' + esc( fb.text ) + '</textarea>' +
			( '<label class="a-check" style="margin-top:14px"><span>' + __( 'Include my address (', 'stubli' ) ) + esc( host ) + ( __( ') so you can reply', 'stubli' ) + '</span><input type="checkbox" data-addr' ) + ( fb.address ? ' checked' : '' ) + '></label>' +
			'<div style="margin-top:14px">' + ( fb.shot ? '<div class="a-alt"><img src="' + fb.shot.url + ( '" alt="' + esc( __( 'Your screenshot', 'stubli' ) ) + '"><span>' + __( 'Screenshot added ·', 'stubli' ) + ' <button type="button" class="a-text-btn" data-noshot style="min-height:auto;padding:0;text-decoration:underline">' + __( 'Remove', 'stubli' ) + '</button></span></div>' ) :
				'<label class="a-chip">' + icon( 'photo', 16 ) + ( __( 'Add a screenshot', 'stubli' ) + '<input class="a-file" type="file" accept="image/png,image/jpeg,image/webp" data-shot></label>' ) ) + '</div>' +
			( '<p class="a-help" style="margin-top:14px">' + __( 'We also send your Stubli version and phone type, to help fix problems. Nothing else.', 'stubli' ) + '</p>' ) +
			'<div data-msg aria-live="polite">' + ( fb.error ? '<div class="a-notice" role="alert"><p>' + esc( fb.error ) + '</p></div>' : '' ) + '</div>' +
			'<button type="button" class="a-btn wide" style="margin-top:14px" data-send' + ( fb.busy ? ' disabled' : '' ) + '>' + ( fb.busy ? __( 'Sending…', 'stubli' ) : __( 'Send feedback', 'stubli' ) ) + '</button></main>';
		fb.error = '';
		$$( '[data-kind]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { fb.kind = b.dataset.kind; viewFeedback(); } ); } );
		var t = $( '#a-fb' );
		t.addEventListener( 'input', function () { fb.text = t.value; } );
		$( '[data-addr]' ).addEventListener( 'change', function ( e ) { fb.address = e.target.checked; } );
		var sh = $( '[data-shot]' );
		if ( sh ) {
			sh.addEventListener( 'change', function () {
				var f = sh.files && sh.files[ 0 ];
				if ( ! f ) { return; }
				resized( f ).then( function ( b ) { fb.shot = { blob: b, url: URL.createObjectURL( b ) }; viewFeedback(); }, function () { fb.error = __( 'That image couldn\'t be opened. Try a PNG or JPEG.', 'stubli' ); viewFeedback(); } );
			} );
		}
		var ns = $( '[data-noshot]' );
		if ( ns ) { ns.addEventListener( 'click', function () { URL.revokeObjectURL( fb.shot.url ); fb.shot = null; viewFeedback(); } ); }
		$( '[data-send]' ).addEventListener( 'click', function () {
			if ( ! fb.text.trim() ) { msg( ( '<div class="a-notice calm" role="alert"><p>' + __( 'Write a few words first.', 'stubli' ) + '</p></div>' ) ); t.focus(); return; }
			fb.busy = true; viewFeedback();
			var fd = new FormData();
			fd.append( 'kind', fb.kind ); fd.append( 'message', fb.text.trim() ); fd.append( 'include_address', fb.address ? '1' : '0' ); fd.append( 'device', device() );
			if ( fb.shot ) { fd.append( 'screenshot', fb.shot.blob, 'screenshot.jpg' ); }
			send( 'POST', 'feedback/send', fd ).then( function () {
				fb.busy = false; fb.sent = true; if ( fb.shot ) { URL.revokeObjectURL( fb.shot.url ); } viewFeedback();
			}, function ( e ) { fb.busy = false; fb.error = ( e && e.message ) || __( 'The note didn\'t go through. Try again in a moment.', 'stubli' ); viewFeedback(); } );
		} );
	}

	/* ── Instagram import ──────────────────────────────────────────────
	 * Reads Instagram's "Download your information" zip (JSON format)
	 * on this device, then sends one post at a time with its original
	 * date and caption. Photos are scaled to 2048px and re-encoded, which
	 * drops location data. Running it twice never makes duplicates.
	 */
	var u8 = function ( b ) { return b.arrayBuffer().then( function ( a ) { return new DataView( a ); } ); };
	function zipOpen( file ) {
		var tailLen = Math.min( file.size, 65557 );
		return u8( file.slice( file.size - tailLen ) ).then( function ( dv ) {
			var eocd = -1;
			for ( var i = dv.byteLength - 22; i >= 0; i-- ) { if ( dv.getUint32( i, true ) === 0x06054b50 ) { eocd = i; break; } }
			if ( eocd < 0 ) { throw new Error( 'notzip' ); }
			var count = dv.getUint16( eocd + 10, true ), cdSize = dv.getUint32( eocd + 12, true ), cdOff = dv.getUint32( eocd + 16, true );
			var base = file.size - tailLen;
			var loc = eocd - 20;
			if ( ( cdOff === 0xffffffff || count === 0xffff ) && loc >= 0 && dv.getUint32( loc, true ) === 0x07064b50 ) {
				var recOff = Number( dv.getBigUint64( loc + 8, true ) );
				return u8( file.slice( recOff, recOff + 56 ) ).then( function ( r ) {
					return readCd( file, Number( r.getBigUint64( 48, true ) ), Number( r.getBigUint64( 40, true ) ) );
				} );
			}
			return readCd( file, cdOff, cdSize );
		} );
	}
	function readCd( file, off, size ) {
		return u8( file.slice( off, off + size ) ).then( function ( dv ) {
			var out = {}, p = 0, dec = new TextDecoder();
			while ( p + 46 <= dv.byteLength && dv.getUint32( p, true ) === 0x02014b50 ) {
				var method = dv.getUint16( p + 10, true ), csize = dv.getUint32( p + 20, true ), usize = dv.getUint32( p + 24, true );
				var nl = dv.getUint16( p + 28, true ), el = dv.getUint16( p + 30, true ), cl = dv.getUint16( p + 32, true ), lho = dv.getUint32( p + 42, true );
				var name = dec.decode( new Uint8Array( dv.buffer, dv.byteOffset + p + 46, nl ) );
				var e = p + 46 + nl, end = e + el;
				while ( e + 4 <= end ) {
					var id = dv.getUint16( e, true ), len = dv.getUint16( e + 2, true ), q = e + 4;
					if ( id === 1 ) {
						if ( usize === 0xffffffff ) { usize = Number( dv.getBigUint64( q, true ) ); q += 8; }
						if ( csize === 0xffffffff ) { csize = Number( dv.getBigUint64( q, true ) ); q += 8; }
						if ( lho === 0xffffffff ) { lho = Number( dv.getBigUint64( q, true ) ); }
					}
					e += 4 + len;
				}
				if ( name.slice( -1 ) !== '/' ) { out[ name ] = { file: file, method: method, csize: csize, off: lho }; }
				p = end + cl;
			}
			return out;
		} );
	}
	function zipRead( ent, type ) {
		return u8( ent.file.slice( ent.off, ent.off + 30 ) ).then( function ( h ) {
			var start = ent.off + 30 + h.getUint16( 26, true ) + h.getUint16( 28, true );
			var raw = ent.file.slice( start, start + ent.csize );
			if ( ent.method === 0 ) { return raw.slice( 0, raw.size, type ); }
			if ( ent.method === 8 && window.DecompressionStream ) {
				return new Response( raw.stream().pipeThrough( new DecompressionStream( 'deflate-raw' ) ) ).blob().then( function ( b ) { return b.slice( 0, b.size, type ); } );
			}
			throw new Error( 'method' );
		} );
	}
	function fixText( s ) { s = String( s || '' ); try { return decodeURIComponent( escape( s ) ); } catch ( e ) { return s; } }
	function mime( name ) {
		var x = name.split( '.' ).pop().toLowerCase();
		return { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', gif: 'image/gif', mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime' }[ x ] || '';
	}
	function resized( blob ) {
		return loadImage( blob ).then( function ( img ) {
			var d = dims( img ), s = Math.min( 1, 2048 / Math.max( d.w, d.h ) );
			var c = draw( img, 0, 0, d.w, d.h, d.w * s, d.h * s );
			if ( img.close ) { img.close(); }
			return toBlob( c, 0.88 );
		} );
	}

	var imp = null;
	function scanImport( files ) {
		imp = { state: 'scanning', posts: [], videos: 0, missing: 0, collection: __( 'From Instagram', 'stubli' ), done: 0, failed: [], stop: false };
		viewImport();
		var entries = {};
		Promise.all( Array.prototype.map.call( files, function ( f ) {
			return zipOpen( f ).then( function ( m ) { Object.keys( m ).forEach( function ( k ) { entries[ k ] = m[ k ]; } ); } );
		} ) ).then( function () {
			var names = Object.keys( entries );
			var jsons = names.filter( function ( n ) { return /(^|\/)posts_\d+\.json$/.test( n ) && ! /archived|recently_deleted/.test( n ); } );
			if ( ! jsons.length ) { throw new Error( names.some( function ( n ) { return /\.html$/.test( n ); } ) ? 'html' : 'noposts' ); }
			var find = function ( uri ) {
				if ( entries[ uri ] ) { return uri; }
				for ( var i = 0; i < names.length; i++ ) { if ( names[ i ].slice( -uri.length - 1 ) === '/' + uri ) { return names[ i ]; } }
				return '';
			};
			return Promise.all( jsons.map( function ( n ) { return zipRead( entries[ n ] ).then( function ( b ) { return b.text(); } ); } ) ).then( function ( texts ) {
				var seen = {};
				texts.forEach( function ( t ) {
					var data; try { data = JSON.parse( t ); } catch ( e ) { return; }
					var list = Array.isArray( data ) ? data : ( data && ( data.ig_posts || data.posts ) ) || [];
					list.forEach( function ( p ) {
						var media = ( p && p.media ) || [];
						var photos = [], firstImage = '';
						media.forEach( function ( m ) {
							var name = find( String( m.uri || '' ) );
							if ( ! name || ! mime( name ) ) { imp.missing++; return; }
							if ( /^video/.test( mime( name ) ) ) { imp.videos++; } else if ( ! firstImage ) { firstImage = name; }
							photos.push( name );
						} );
						if ( ! photos.length ) { return; }
						var ts = +( p.creation_timestamp || ( media[ 0 ] && media[ 0 ].creation_timestamp ) || 0 );
						var cap = fixText( p.title || ( media[ 0 ] && media[ 0 ].title ) || '' ).slice( 0, B.maxCaption );
						var key = 'ig:' + ts + ':' + ( firstImage || photos[ 0 ] ).split( '/' ).pop().replace( /[^A-Za-z0-9_.-]/g, '' ).slice( 0, 80 );
						if ( seen[ key ] ) { return; }
						seen[ key ] = 1;
						imp.posts.push( { ts: ts, caption: cap, photos: photos.slice( 0, B.maxPhotos ), cover: firstImage, extra: Math.max( 0, photos.length - B.maxPhotos ), key: key, on: true } );
					} );
				} );
				imp.posts.sort( function ( a, b ) { return a.ts - b.ts; } );
				imp.entries = entries;
				imp.state = imp.posts.length ? 'ready' : 'empty';
				viewImport();
			} );
		} ).catch( function ( e ) {
			imp.state = 'error';
			imp.error = e.message === 'html' ? __( 'This download is the HTML version. Ask Instagram for a new download and choose JSON as the format.', 'stubli' ) :
				e.message === 'notzip' ? __( 'That file isn\'t a zip file. Choose the file Instagram sent you, without unpacking it.', 'stubli' ) :
				e.message === 'noposts' ? __( 'There are no posts in this download. When you request it, tick Posts (or Content).', 'stubli' ) :
				__( 'This download couldn\'t be read here. Try it on a computer with a current browser.', 'stubli' );
			viewImport();
		} );
	}
	function when( ts ) { return ts ? new Date( ts * 1000 ).toLocaleDateString( undefined, { month: 'short', year: 'numeric' } ) : ''; }
	function viewImport() {
		var s = imp, body = '';
		if ( ! s || s.state === 'error' ) {
			body = ( '<p class="muted">' + __( 'Instagram lets you download everything you\'ve posted. Stubli reads that download on this device and brings your photos over, with their original dates and captions.', 'stubli' ) + '</p>' ) +
				( '<h2 class="a-label">' + __( '1. Ask Instagram for your download', 'stubli' ) + '</h2><ol class="a-steps"><li>' + __( 'In Instagram, open your profile, the menu, then', 'stubli' ) + ' <strong>' + __( 'Accounts Centre', 'stubli' ) + '</strong>.</li><li>' + __( 'Choose', 'stubli' ) + ' <strong>' + __( 'Your information and permissions', 'stubli' ) + '</strong> → <strong>' + __( 'Download your information', 'stubli' ) + '</strong>.</li><li>' + __( 'Pick', 'stubli' ) + ' <strong>' + __( 'Some of your information', 'stubli' ) + '</strong> → <strong>' + __( 'Posts', 'stubli' ) + '</strong>' + __( ', then', 'stubli' ) + ' <strong>' + __( 'Download to device', 'stubli' ) + '</strong>.</li><li>' + __( 'Set', 'stubli' ) + ' <strong>' + __( 'Date range: All time', 'stubli' ) + '</strong>, <strong>' + __( 'Format: JSON', 'stubli' ) + '</strong> ' + __( 'and', 'stubli' ) + ' <strong>' + __( 'Media quality: High', 'stubli' ) + '</strong>.</li></ol>' ) +
				( '<p class="a-help">' + __( 'Instagram emails you when it\'s ready, which can take a few hours. Big accounts may get several zip files: choose them all.', 'stubli' ) + '</p>' ) +
				( '<h2 class="a-label">' + __( '2. Choose the zip file', 'stubli' ) + '</h2><label class="a-btn">' ) + icon( 'plus', 18 ) + ( __( 'Choose zip files', 'stubli' ) + '<input class="a-file" type="file" accept=".zip,application/zip" multiple data-zip></label>' ) +
				( s && s.error ? '<div class="a-notice" role="alert"><p>' + esc( s.error ) + '</p></div>' : '' );
		} else if ( s.state === 'scanning' ) {
			body = ( '<div class="a-notice calm" aria-live="polite"><p>' + __( 'Reading your download…', 'stubli' ) + '</p></div>' );
		} else if ( s.state === 'empty' ) {
			body = ( '<div class="a-notice calm"><p>' + __( 'No photo or video posts found in this download.', 'stubli' ) + '</p></div>' );
		} else if ( s.state === 'ready' ) {
			var on = s.posts.filter( function ( p ) { return p.on; } ).length;
			body = '<p>' + _f( __( 'Found %s from %s to %s.', 'stubli' ), '<strong>' + _f( __( '%s posts', 'stubli' ), s.posts.length ) + '</strong>', esc( when( s.posts[ 0 ].ts ) ), esc( when( s.posts[ s.posts.length - 1 ].ts ) ) ) +
				( s.videos ? ' ' + ( ( B.videoTypes || [] ).length ? __( 'Videos up to a minute come along; longer ones stay behind.', 'stubli' ) : esc( B.noVideo || '' ) + ' ' + __( 'So the videos in this download stay behind.', 'stubli' ) ) : '' ) + '</p>' +
				( '<label class="a-label" for="a-impcol">' + __( 'Put them in this collection', 'stubli' ) + '</label><input id="a-impcol" class="a-field" maxlength="40" value="' ) + esc( s.collection ) + '">' +
				( '<div class="a-row" style="margin-top:18px"><h2 class="a-label">' + __( 'Choose posts', 'stubli' ) + '</h2><button type="button" class="a-text-btn" data-all>' ) + ( on === s.posts.length ? __( 'Select none', 'stubli' ) : __( 'Select all', 'stubli' ) ) + '</button></div>' +
				'<div class="a-thumbs a-imp-grid">' + s.posts.map( function ( p, i ) {
					return '<button type="button" class="a-thumb a-imp' + ( p.on ? ' is-on' : '' ) + '" data-tog="' + i + '" aria-pressed="' + p.on + '" aria-label="' + esc( when( p.ts ) + ( p.caption ? ': ' + p.caption.slice( 0, 60 ) : '' ) ) + '"><img alt="" data-src="' + i + '">' + ( p.photos.length > 1 ? '<span class="a-order">' + p.photos.length + '</span>' : '' ) + ( ! p.cover ? '<span class="a-vid-dur" aria-hidden="true">' + icon( 'play', 12 ) + ( __( 'Video', 'stubli' ) + '</span>' ) : '' ) + '<span class="a-imp-check" aria-hidden="true">' + icon( 'check', 16 ) + '</span></button>';
				} ).join( '' ) + '</div>' +
				( '<p class="a-help" style="margin-top:14px">' + __( 'Captions and dates come along. Comments and likes stay on Instagram. Location details are removed. Keep this screen open while it works.', 'stubli' ) + '</p>' ) +
				'<button type="button" class="a-btn wide" style="margin-top:12px" data-go-import' + ( on ? '' : ' disabled' ) + '>' + ( on === 1 ? __( 'Import 1 post', 'stubli' ) : _f( __( 'Import %s posts', 'stubli' ), on ) ) + '</button>';
		} else if ( s.state === 'running' ) {
			var total = s.queue.length;
			body = '<div class="a-notice calm" aria-live="polite"><p>' + _f( __( 'Importing %s of %s…', 'stubli' ), Math.min( s.done + 1, total ), total ) + '</p><div class="a-progress"><span style="width:' + Math.round( 100 * s.done / total ) + '%"></span></div></div>' +
				( '<p class="a-help">' + __( 'You can keep using your phone, but leave this screen open. If it stops, start again: posts already imported are skipped.', 'stubli' ) + '</p><button type="button" class="a-btn quiet" data-stop style="margin-top:8px">' + __( 'Stop', 'stubli' ) + '</button>' );
		} else if ( s.state === 'done' ) {
			var ok = s.ok || 0;
			body = '<div class="a-done" style="padding-top:12px"><span class="a-tick">' + icon( 'check', 28 ) + '</span><h2>' + ( s.stop ? __( 'Stopped', 'stubli' ) : __( 'Done', 'stubli' ) ) + '</h2><p class="muted">' + ( s.collection && ok ? ( ok === 1 ? _f( __( '1 post imported into %s.', 'stubli' ), esc( s.collection ) ) : _f( __( '%s posts imported into %s.', 'stubli' ), ok, esc( s.collection ) ) ) : ( ok === 1 ? __( '1 post imported.', 'stubli' ) : _f( __( '%s posts imported.', 'stubli' ), ok ) ) ) + ( s.dup ? ' ' + ( s.dup === 1 ? __( '1 was already on your page, so nothing was doubled.', 'stubli' ) : _f( __( '%s were already on your page, so nothing was doubled.', 'stubli' ), s.dup ) ) : '' ) +
				( s.failed.length ? ' ' + _f( __( '%s couldn\'t be imported; try again to retry them.', 'stubli' ), s.failed.length ) : '' ) + ( s.long ? ' ' + ( s.long === 1 ? __( 'One video was longer than a minute and stayed behind.', 'stubli' ) : _f( __( '%s videos were longer than a minute and stayed behind.', 'stubli' ), s.long ) ) : '' ) + ( s.bad ? ' ' + ( s.bad === 1 ? __( 'One video couldn\'t be read and stayed behind.', 'stubli' ) : _f( __( '%s videos couldn\'t be read and stayed behind.', 'stubli' ), s.bad ) ) : '' ) + ( s.novid ? ' ' + ( s.novid === 1 ? __( 'One video stayed behind, because your site can\'t take videos.', 'stubli' ) : _f( __( '%s videos stayed behind, because your site can\'t take videos.', 'stubli' ), s.novid ) ) : '' ) + ( s.stop && s.queue.length ? ' ' + _f( __( '%s still to go.', 'stubli' ), s.queue.length ) : '' ) + '</p><div class="a-actions"><a class="a-btn" href="' + esc( B.home ) + ( '">' + __( 'See your page', 'stubli' ) + '</a>' ) + ( s.failed.length || s.stop ? ( '<button type="button" class="a-btn quiet" data-retry>' + __( 'Try again', 'stubli' ) + '</button>' ) : '' ) + '</div></div>';
		}
		root.innerHTML = '<header class="a-head"><a class="a-text-btn" href="' + cameFrom + '" aria-label="' + esc( __( 'Back', 'stubli' ) ) + '">' + icon( 'back', 22 ) + ( '</a><h1>' + __( 'From Instagram', 'stubli' ) + '</h1><span></span></header><main class="a-compose" id="main">' ) + body + '</main>';
		var z = $( '[data-zip]' );
		if ( z ) { z.addEventListener( 'change', function () { if ( z.files.length ) { scanImport( z.files ); } } ); }
		var col = $( '#a-impcol' );
		if ( col ) { col.addEventListener( 'input', function () { s.collection = col.value; } ); }
		$$( '[data-tog]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { var p = s.posts[ +b.dataset.tog ]; p.on = ! p.on; b.classList.toggle( 'is-on', p.on ); b.setAttribute( 'aria-pressed', p.on ); updateCount(); } ); } );
		var all = $( '[data-all]' );
		if ( all ) { all.addEventListener( 'click', function () { var on = s.posts.every( function ( p ) { return p.on; } ); s.posts.forEach( function ( p ) { p.on = ! on; } ); viewImport(); } ); }
		var go = $( '[data-go-import]' );
		if ( go ) { go.addEventListener( 'click', function () { runImport( s.posts.filter( function ( p ) { return p.on; } ) ); } ); }
		var st = $( '[data-stop]' );
		if ( st ) { st.addEventListener( 'click', function () { s.stop = true; st.disabled = true; st.textContent = __( 'Stopping after this post…', 'stubli' ); } ); }
		var rt = $( '[data-retry]' );
		if ( rt ) { rt.addEventListener( 'click', function () { runImport( s.queue ); } ); }
		lazyThumbs();
	}
	function updateCount() {
		var on = imp.posts.filter( function ( p ) { return p.on; } ).length, go = $( '[data-go-import]' );
		go.disabled = ! on; go.textContent = on === 1 ? __( 'Import 1 post', 'stubli' ) : _f( __( 'Import %s posts', 'stubli' ), on );
	}
	var thumbUrls = [];
	function lazyThumbs() {
		var imgs = $$( 'img[data-src]' );
		if ( ! imgs.length ) { return; }
		var load = function ( img ) {
			var p = imp.posts[ +img.dataset.src ];
			img.removeAttribute( 'data-src' );
			if ( ! p.cover ) { return; }
			zipRead( imp.entries[ p.cover ], mime( p.cover ) ).then( function ( b ) { var u = URL.createObjectURL( b ); thumbUrls.push( u ); img.src = u; } ).catch( function () {} );
		};
		if ( ! ( 'IntersectionObserver' in window ) ) { imgs.slice( 0, 60 ).forEach( load ); return; }
		var io = new IntersectionObserver( function ( list ) { list.forEach( function ( e ) { if ( e.isIntersecting ) { io.unobserve( e.target ); load( e.target ); } } ); }, { rootMargin: '400px' } );
		imgs.forEach( function ( i ) { io.observe( i ); } );
	}
	function runImport( queue ) {
		var s = imp, lock = null;
		thumbUrls.forEach( URL.revokeObjectURL ); thumbUrls = [];
		s.queue = queue; s.done = 0; s.ok = 0; s.dup = 0; s.long = 0; s.bad = 0; s.novid = 0; s.failed = []; s.stop = false; s.state = 'running';
		if ( navigator.wakeLock ) { navigator.wakeLock.request( 'screen' ).then( function ( l ) { lock = l; }, function () {} ); }
		viewImport();
		var next = function () {
			if ( s.stop || s.done >= queue.length ) {
				if ( lock ) { lock.release().catch( function () {} ); }
				if ( s.stop ) { s.queue = queue.slice( s.done ).concat( s.failed ); s.failed = []; }
				s.state = 'done'; viewImport(); return;
			}
			var p = queue[ s.done ];
			Promise.all( p.photos.map( function ( n ) {
				if ( /^video/.test( mime( n ) ) ) {
					if ( ! canVideo( mime( n ) ) ) { s.novid++; return null; }
					return zipRead( s.entries[ n ], mime( n ) ).then( function ( blob ) {
						return videoInfo( blob ).catch( function () { return videoInfoFromFile( blob ); } ).then( function ( v ) {
							URL.revokeObjectURL( v.url ); URL.revokeObjectURL( v.thumb );
							if ( v.duration > MAX_VIDEO + 0.5 ) { s.long++; return null; }
							return stripLocation( blob ).then( function ( clean ) { return { video: clean, poster: v.poster, ext: /quicktime/.test( mime( n ) ) ? '.mov' : '.mp4' }; } );
						} );
					} ).catch( function () { s.bad++; return null; } );
				}
				return zipRead( s.entries[ n ], mime( n ) ).then( resized );
			} ) ).then( function ( blobs ) {
				blobs = blobs.filter( Boolean );
				if ( ! blobs.length ) { return { skipped: true }; }
				var fd = new FormData();
				blobs.forEach( function ( b, i ) {
					if ( b.video ) { fd.append( 'photos[]', b.video, 'instagram-' + ( i + 1 ) + b.ext ); fd.append( 'posters[' + i + ']', b.poster, 'instagram-' + ( i + 1 ) + '-cover.jpg' ); }
					else { fd.append( 'photos[]', b, 'instagram-' + ( i + 1 ) + '.jpg' ); }
					fd.append( 'alts[]', '' );
				} );
				fd.append( 'caption', p.caption );
				fd.append( 'collection', ( s.collection || '' ).trim() );
				fd.append( 'date', String( p.ts ) );
				fd.append( 'import_key', p.key );
				return send( 'POST', 'posts', fd );
			} ).then( function ( r ) { if ( r && r.skipped ) { return; } if ( r && r.duplicate ) { s.dup++; } else { s.ok++; } }, function () { s.failed.push( p ); } ).then( function () {
				s.done++;
				var t = $( '.a-notice p' ), bar = $( '.a-progress span' );
				if ( t ) { t.textContent = _f( __( 'Importing %s of %s…', 'stubli' ), Math.min( s.done + 1, queue.length ), queue.length ); }
				if ( bar ) { bar.style.width = Math.round( 100 * s.done / queue.length ) + '%'; }
				next();
			} );
		};
		next();
	}

	/* ── Shared bits: Photo/Journal switch, Cancel ── */
	function bindCommon() {
		// Photo or Journal: the other side of the composer takes this one's place in history.
		$$( '[data-go]' ).forEach( function ( b ) { b.addEventListener( 'click', function () { if ( b.dataset.go !== location.hash ) { goReplace( b.dataset.go ); } } ); } );
		var c = $( '[data-cancel]' );
		if ( c ) {
			c.addEventListener( 'click', function () {
				if ( post && post.photos.length && ! c.dataset.sure ) {
					c.dataset.sure = '1'; c.textContent = __( 'Discard?', 'stubli' ); c.setAttribute( 'aria-label', __( 'Discard this post. Press again to confirm.', 'stubli' ) );
					setTimeout( function () { if ( c.isConnected ) { delete c.dataset.sure; c.textContent = __( 'Cancel', 'stubli' ); c.removeAttribute( 'aria-label' ); } }, 3000 );
					return;
				}
				if ( post ) { post.photos.forEach( function ( ph ) { URL.revokeObjectURL( ph.thumb ); } ); }
				post = null; navExit( COMPOSE, '' ); // Back to where the composer was opened, leaving no trace.
			} );
		}
		var cj = $( '[data-cancel-j]' );
		if ( cj ) { cj.addEventListener( 'click', function () { navExit( COMPOSE, '' ); } ); }
	}

	/* ── Feels like a phone's app (0.61.2): opens fast and offline, pull to refresh, the app's own sign-in, small tells ── */
	// The app's icon shows how many letters wait (installed apps that support it; nothing otherwise).
	var badgeWas = -1;
	function appBadge( n ) {
		n = Math.max( 0, +n || 0 );
		if ( n === badgeWas ) { return; }
		badgeWas = n;
		try {
			if ( n && navigator.setAppBadge ) { navigator.setAppBadge( n ).catch( function () {} ); } else if ( ! n && navigator.clearAppBadge ) { navigator.clearAppBadge().catch( function () {} ); }
		} catch ( e ) {}
	}
	// The logo's wink (DESIGN.md §23): the right eye, once. Pure CSS, off with reduced motion.
	function wink( w ) {
		w = w || $( '.a-wordmark' );
		if ( ! w ) { return; }
		w.classList.remove( 'is-wink' ); void w.offsetWidth; w.classList.add( 'is-wink' );
	}
	// Signed out: forget the feed kept on this phone and the app's kept page, then offer to sign in, in Stubli's look.
	function forgetFeed() {
		tmForget();
		try { for ( var i = localStorage.length - 1; i >= 0; i-- ) { var k = localStorage.key( i ); if ( k && 0 === k.indexOf( 'stubli-feed-cache' ) ) { localStorage.removeItem( k ); } } } catch ( e ) {}
		try { if ( navigator.serviceWorker && navigator.serviceWorker.controller ) { navigator.serviceWorker.controller.postMessage( { type: 'stubli-signed-out' } ); } } catch ( e ) {}
	}
	var signin = { shown: false };
	function sessionEnded() {
		forgetFeed();
		if ( signin.shown || ! B.login ) { return; }
		signin.shown = true;
		var was = document.activeElement, d = document.createElement( 'div' );
		d.className = 'a-signin'; d.setAttribute( 'role', 'dialog' ); d.setAttribute( 'aria-modal', 'true' ); d.setAttribute( 'aria-labelledby', 'a-signin-t' );
		d.innerHTML = '<button type="button" class="a-text-btn a-signin-x" aria-label="' + esc( __( 'Close', 'stubli' ) ) + '">' + icon( 'x', 22 ) + '</button>' +
			'<div class="a-signin-in">' + wordmark() + '<p id="a-signin-t">' + esc( __( 'Your session ended. Please sign in again and try once more.', 'stubli' ) ) + '</p>' +
			'<a class="a-btn wide" href="' + esc( B.login ) + '">' + esc( __( 'Sign in', 'stubli' ) ) + '</a></div>';
		document.body.appendChild( d );
		root.setAttribute( 'inert', '' );
		var x = d.querySelector( '.a-signin-x' ), go = d.querySelector( '.a-btn' );
		var key = function ( e ) {
			if ( e.key === 'Escape' ) { e.stopPropagation(); close(); } else if ( e.key === 'Tab' ) { e.preventDefault(); ( document.activeElement === go ? x : go ).focus(); }
		};
		var close = function () { d.remove(); root.removeAttribute( 'inert' ); document.removeEventListener( 'keydown', key, true ); if ( was && was.focus && was.isConnected ) { was.focus(); } };
		x.addEventListener( 'click', close );
		document.addEventListener( 'keydown', key, true );
		go.focus();
		wink( d.querySelector( '.a-wordmark' ) );
	}
	// Opened from the kept copy after signing out on this browser (the site leaves a plain flag on sign-out).
	if ( /(?:^|;\s*)stubli_out=1(?:;|$)/.test( document.cookie || '' ) ) { sessionEnded(); }
	// Keep the app's own files for opening fast and offline (sw.js). Never the feed or anything from the site's API.
	function swWords() {
		return { type: 'stubli-words', lang: document.documentElement.lang || '', mode: document.documentElement.getAttribute( 'data-mode' ) || '', offline: __( 'No connection right now. Try again when you\'re back online.', 'stubli' ), retry: __( 'Try again', 'stubli' ), ended: __( 'Your session ended. Please sign in again and try once more.', 'stubli' ), go: __( 'Sign in', 'stubli' ), login: B.login || '' };
	}
	if ( 'serviceWorker' in navigator && B.sw && B.swScope && ! B.demo ) {
		var swGo = function () {
			navigator.serviceWorker.register( B.sw, { scope: B.swScope } ).then( function () { return navigator.serviceWorker.ready; } ).then( function ( reg ) { if ( reg.active ) { reg.active.postMessage( swWords() ); } } ).catch( function () {} );
			navigator.serviceWorker.addEventListener( 'controllerchange', function () { if ( navigator.serviceWorker.controller ) { navigator.serviceWorker.controller.postMessage( swWords() ); } } );
		};
		if ( document.readyState === 'complete' ) { swGo(); } else { window.addEventListener( 'load', swGo ); }
	}
	// The phone's status bar in the app's colour: Light or Paper.
	var themeMeta = document.querySelector( 'meta[name="theme-color"]' );
	function themeColor() { if ( themeMeta ) { themeMeta.setAttribute( 'content', document.documentElement.getAttribute( 'data-mode' ) === 'paper' ? '#f5efe6' : '#fbfaf8' ); } }
	if ( themeMeta && window.MutationObserver ) { new MutationObserver( themeColor ).observe( document.documentElement, { attributes: true, attributeFilter: [ 'data-mode' ] } ); }
	themeColor();
	// How much of the page the keyboard covers (iPhone): what's pinned to the bottom lifts above it (CSS --a-kb).
	if ( window.visualViewport ) {
		var kb = function () {
			var vv = window.visualViewport, h = Math.max( 0, Math.round( document.documentElement.clientHeight - vv.height - vv.offsetTop ) );
			document.documentElement.style.setProperty( '--a-kb', h + 'px' );
			document.documentElement.classList.toggle( 'a-kb-open', h > 80 );
		};
		window.visualViewport.addEventListener( 'resize', kb );
		window.visualViewport.addEventListener( 'scroll', kb );
	}
	// Pull to refresh on Home: touch only, from the very top. The page follows the finger (half its travel) and a small
	// logo face comes in above it as you pull; past the line its right eye closes, and letting go refreshes. It stays
	// while the feed loads, then goes and the logo winks. No words. (0.61.3: lighter pull, the face as the cue.)
	var PTR_GO = 36, PTR_MAX = 56, PTR_HOLD = 44, PTR_EASE = ' cubic-bezier(0.2, 0, 0, 1)';
	var ptr = { y0: -1, dy: 0, busy: false, armed: false };
	function onHome() { return location.hash === '' || location.hash === '#home'; }
	// What a pull refreshes where you are (Letters and What's new too since 0.66.0): null where there's nothing to pull.
	function ptrWhere() {
		var h = location.hash;
		if ( onHome() ) { return feed.loaded && ! feed.loading ? { h: h, load: function () { return loadFeed( true ); }, show: renderHome, sync: true } : null; }
		if ( '#letters' === h ) { return lt.loaded ? { h: h, load: loadLetters, show: renderLetters } : null; }
		if ( '#whatsnew' === h ) { return wn.loaded ? { h: h, load: wnLoad, show: renderWhatsNew } : null; }
		return null;
	}
	function ptrMove( m, y, ease ) {
		if ( ! m ) { return; }
		m.style.transition = ease && ! reducedMotion() ? 'transform 200ms' + PTR_EASE : 'none';
		m.style.transform = y ? 'translateY(' + y + 'px)' : '';
	}
	function ptrFace() {
		var f = document.querySelector( '.a-ptr' );
		if ( ! f ) {
			f = document.createElement( 'span' ); f.className = 'a-ptr'; f.setAttribute( 'aria-hidden', 'true' );
			f.innerHTML = '<svg viewBox="0 0 60 80"><path d="M10.5 35.5V52a19.5 19.5 0 0 0 39 0V35.5" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round"/><circle cx="19" cy="15" r="6.2" fill="currentColor"/><circle cx="41" cy="15" r="6.2" fill="currentColor"/></svg>';
			document.body.appendChild( f );
		}
		return f;
	}
	// The face sits in the gap the pull opens: it comes in (opacity, scale) as the pull grows to the line.
	function ptrShow( y, ease ) {
		var f = ptrFace(), p = Math.min( 1, y / PTR_GO );
		f.style.transition = ease && ! reducedMotion() ? 'transform 200ms' + PTR_EASE + ', opacity 200ms' + PTR_EASE : 'none';
		f.style.opacity = y ? String( p ) : '0';
		f.style.transform = 'translateY(' + Math.round( ( y - 32 ) / 2 ) + 'px) scale(' + ( 0.5 + 0.5 * p ).toFixed( 3 ) + ')';
	}
	function ptrArm( on ) {
		if ( on === ptr.armed ) { return; }
		ptr.armed = on; ptrFace().classList.toggle( 'is-armed', on );
		if ( on && navigator.vibrate ) { try { navigator.vibrate( 10 ); } catch ( e ) {} }
	}
	window.addEventListener( 'touchstart', function ( e ) {
		ptr.y0 = -1; ptr.dy = 0;
		if ( ptr.busy || ! ptrWhere() || e.touches.length !== 1 || window.scrollY > 0 || signin.shown || ( e.target.closest && e.target.closest( '.a-sheet, input, textarea, select, [contenteditable]' ) ) ) { return; }
		ptr.y0 = e.touches[ 0 ].clientY;
	}, { passive: true } );
	window.addEventListener( 'touchmove', function ( e ) {
		if ( ptr.y0 < 0 ) { return; }
		ptr.dy = window.scrollY > 0 ? 0 : Math.max( 0, e.touches[ 0 ].clientY - ptr.y0 );
		var y = Math.min( Math.round( ptr.dy * 0.5 ), PTR_MAX );
		ptrMove( $( '.a-main' ), y ); ptrShow( y ); ptrArm( y >= PTR_GO );
	}, { passive: true } );
	function ptrEnd( e ) {
		if ( ptr.y0 < 0 ) { return; }
		var m = $( '.a-main' ), go = 'touchend' === e.type && ptr.armed;
		ptr.y0 = -1; ptrArm( false );
		if ( ! go ) { ptrMove( m, 0, true ); ptrShow( 0, true ); return; }
		ptrRefresh();
	}
	// Refreshes the screen you're on (pull, or tapping Home at its top): the face holds while it loads, then winks.
	function ptrRefresh() {
		var w = ptrWhere(), m = $( '.a-main' );
		if ( ptr.busy || ! w ) { return; }
		ptr.busy = true; ptrMove( m, PTR_HOLD, true ); ptrShow( PTR_HOLD, true );
		if ( m ) { m.setAttribute( 'aria-busy', 'true' ); }
		var show = function () { if ( location.hash === w.h ) { var y = window.scrollY; w.show(); window.scrollTo( 0, y ); } };
		var end = function () {
			ptrMove( $( '.a-main' ), 0, true ); ptrShow( 0, true );
			setTimeout( function () {
				ptr.busy = false; show(); wink();
				// Ask the site to fetch anything brand new, then refresh quietly (as when Home opens).
				if ( w.sync ) { send( 'POST', 'sync', {} ).then( function ( r ) { if ( r && r.new_items > 0 ) { loadFeed( true ).then( show ); } }, function () {} ); }
			}, reducedMotion() ? 0 : 200 );
		};
		Promise.resolve( w.load() ).then( end, end );
	}
	window.addEventListener( 'touchend', ptrEnd, { passive: true } );
	window.addEventListener( 'touchcancel', ptrEnd, { passive: true } );
	appBadge( B.unread );

	// A steady screen (0.78.0, iPhone check: Letters, What's new and Edit profile showed grey boxes for a second or two).
	// A moment after the app opens, Letters and What's new are asked quietly, so their tabs draw at once when tapped;
	// You asks for Edit page's answers the same way. Nothing is kept on the phone, and What's new is marked as seen
	// only once you open it.
	function warmBar() {
		if ( document.hidden || ! B.setupDone ) { return; }
		if ( ! lt.loaded && ! wn.loaded && ! wn.fetched ) { warmTogether( [ 'letters', 'follows', 'queue', 'activity', 'library/news', 'notes', 'news/mine', 'dots' ] ); }
		if ( ! lt.loaded ) { loadLetters(); }
		loadFollows();
		if ( ! wn.loaded && ! wn.fetched ) { wnFetch(); }
	}
	setTimeout( warmBar, 2500 );
	document.addEventListener( 'pointerdown', function ( e ) {
		var a = e.target && e.target.closest ? e.target.closest( 'a[href="#about"]' ) : null;
		if ( a ) { abWarm(); }
	}, { capture: true, passive: true } );
	// A ring shows where focus is only for keys (0.78.0, iPhone check: a heavy ring stayed on the next-card arrow after a
	// tap, because focus is put back on it after the redraw). A tap or click hides rings until a key is pressed.
	( function () {
		var h = document.documentElement, set = function ( v ) { if ( h.getAttribute( 'data-input' ) !== v ) { h.setAttribute( 'data-input', v ); } };
		document.addEventListener( 'pointerdown', function () { set( 'pointer' ); }, { capture: true, passive: true } );
		document.addEventListener( 'keydown', function ( e ) { if ( ! e.metaKey && ! e.ctrlKey && ! e.altKey ) { set( 'keys' ); } }, true );
	}() );

	route();
}() );
