/* Stubli: the daily summary, and the app's own files kept for opening fast and offline (0.61.2). No tracking. */
/* The app's address is this worker's scope; the icon comes with each notification. */
/* The plugin puts STUBLI_SW (its version and where the app's files are) in front of this file, so each update is a new worker. */
var APP = self.registration.scope;
var CFG = self.STUBLI_SW || {};
var CACHE = 'stubli-app-' + ( CFG.v || '0' );
var ASSETS = CFG.assets || '';
// Words for the offline and signed-out pages, in the site's language, sent by the app (never anyone's data).
var WORDS = APP + '?stubli-words';
self.addEventListener( 'install', function ( e ) {
	self.skipWaiting();
	// Best effort: a file that can't be fetched now is kept the next time the app asks for it.
	e.waitUntil( caches.open( CACHE ).then( function ( c ) {
		var files = ASSETS ? [ 'app.js?ver=' + CFG.v, 'app.css?ver=' + CFG.v, 'icon-180.png', 'icon-192.png', 'icon-512.png' ].map( function ( f ) { return c.add( ASSETS + f ).catch( function () {} ); } ) : [];
		return Promise.all( files.concat( shellFrom( fetch( APP, { credentials: 'same-origin', redirect: 'manual' } ), c ).catch( function () {} ) ) );
	} ) );
} );
self.addEventListener( 'activate', function ( e ) {
	// A new version: the files of the one before go.
	e.waitUntil( caches.keys().then( function ( keys ) {
		return Promise.all( keys.filter( function ( k ) { return 0 === k.indexOf( 'stubli-app-' ) && k !== CACHE; } ).map( function ( k ) { return caches.delete( k ); } ) );
	} ).then( function () { return self.clients.claim(); } ) );
} );
// Keeps the app's page only when it really is the app (not a sign-in page or an error).
function shellFrom( p, c ) {
	return p.then( function ( res ) {
		if ( res.ok && 'basic' === res.type && ! res.redirected && /text\/html/.test( res.headers.get( 'Content-Type' ) || '' ) ) {
			return c.put( APP, res.clone() ).catch( function () {} ).then( function () { return res; } );
		}
		return res;
	} );
}
function esc( s ) { return String( s == null ? '' : s ).replace( /[&<>"']/g, function ( ch ) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ ch ]; } ); }
function words() {
	return caches.open( CACHE ).then( function ( c ) { return c.match( WORDS ); } ).then( function ( r ) { return r ? r.json() : {}; } ).catch( function () { return {}; } );
}
// A small page in Stubli's look: the smiling ü, one line, and a way on. Only the app's existing words.
function page( w, text, link, label, forget ) {
	var bg = 'paper' === w.mode ? '#f5efe6' : '#fbfaf8';
	var html = '<!doctype html><html lang="' + esc( w.lang || 'en' ) + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="' + bg + '"><title>Stubli</title>' +
		'<style>html,body{margin:0;height:100%;overscroll-behavior:none}body{background:' + bg + ';color:#22201d;font:400 16px/1.5 Figtree,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}' +
		'main{min-height:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:24px max(24px,env(safe-area-inset-right)) calc(24px + env(safe-area-inset-bottom)) max(24px,env(safe-area-inset-left));text-align:center}' +
		'svg{width:48px;height:64px;color:#4f6a4a}p{margin:0;max-width:30ch}a{min-height:44px;min-width:44px;padding:0 24px;border-radius:999px;background:#4f6a4a;color:#fff;font-weight:650;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}a:focus-visible{outline:2px solid #22201d;outline-offset:2px}</style></head>' +
		'<body><main><svg viewBox="0 0 60 80" role="img" aria-label="Stubli"><path d="M10.5 35.5V52a19.5 19.5 0 0 0 39 0V35.5" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round"/><circle cx="19" cy="15" r="6.2" fill="currentColor"/><circle cx="41" cy="15" r="6.2" fill="currentColor"/></svg>' +
		'<p>' + esc( text ) + '</p>' + ( link && label ? '<a href="' + esc( link ) + '">' + esc( label ) + '</a>' : '' ) + '</main>' +
		// Signed out: the feed kept on this phone for opening fast goes too.
		( forget ? '<script>try{for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);if(k&&k.indexOf("stubli-feed-cache")===0){localStorage.removeItem(k);}}}catch(e){}</script>' : '' ) +
		'</body></html>';
	return new Response( html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } } );
}
function offline() {
	return words().then( function ( w ) { return page( w, w.offline || 'No connection right now. Try again when you\'re back online.', APP, w.retry || 'Try again' ); } );
}
// The app's page: always from the site when it answers (so an update shows at once), the kept copy only when offline.
function shell( req ) {
	var u = new URL( req.url ), plain = u.origin + u.pathname === APP && ! u.search;
	return caches.open( CACHE ).then( function ( c ) {
		return shellFrom( fetch( req ), plain ? c : { put: function () { return Promise.resolve(); } } ).then( function ( res ) {
			// Sent to sign in: the kept page holds the old session's name and nonce, so it goes, and the app's own
			// sign-in page shows instead of WordPress's (when the app has sent its words; otherwise WordPress's).
			if ( plain && 'opaqueredirect' === res.type ) {
				return c.delete( APP ).then( words ).then( function ( w ) { return w.ended && w.login ? page( w, w.ended, w.login, w.go, true ) : res; } );
			}
			return res;
		}, function () {
			return ( u.search ? Promise.resolve( null ) : c.match( APP ) ).then( function ( hit ) { return hit || offline(); } );
		} );
	} );
}
// The app's own scripts, styles, icons and fonts. Never REST answers or anything else with someone's data.
function isAsset( req, u ) {
	if ( /\/wp-json\/|rest_route=|admin-ajax\.php/.test( u.pathname + u.search ) ) { return false; }
	if ( ASSETS && 0 === req.url.indexOf( ASSETS ) && /\.(js|css|png|svg|webp|woff2?)$/.test( u.pathname ) ) { return true; }
	return u.origin === self.location.origin && ( /\/wp-includes\/js\/dist\/[\w.-]+\.js$/.test( u.pathname ) || ( 'font' === req.destination && /\.woff2?$/.test( u.pathname ) ) );
}
// Versioned files (?ver=): the kept copy at once, refreshed behind. Others: the site first.
function asset( e, req, u ) {
	return caches.open( CACHE ).then( function ( c ) {
		var keep = function ( res ) { if ( res && res.ok && 'basic' === res.type ) { c.put( req, res.clone() ).catch( function () {} ); } return res; };
		var net = fetch( req ).then( keep );
		if ( ! /[?&]ver=/.test( u.search ) ) {
			return net.catch( function () { return c.match( req ).then( function ( hit ) { return hit || Response.error(); } ); } );
		}
		return c.match( req ).then( function ( hit ) {
			if ( hit ) { e.waitUntil( net.catch( function () {} ) ); return hit; }
			return net;
		} );
	} );
}
self.addEventListener( 'fetch', function ( e ) {
	var req = e.request;
	if ( 'GET' !== req.method ) { return; }
	var u = new URL( req.url );
	if ( 'navigate' === req.mode ) {
		if ( 0 === ( u.origin + u.pathname ).indexOf( APP ) ) { e.respondWith( shell( req ) ); }
		return;
	}
	if ( isAsset( req, u ) ) { e.respondWith( asset( e, req, u ) ); }
} );
self.addEventListener( 'message', function ( e ) {
	var d = e.data || {};
	if ( 'stubli-signed-out' === d.type ) {
		e.waitUntil( caches.open( CACHE ).then( function ( c ) { return c.delete( APP ); } ) );
		return;
	}
	if ( 'stubli-words' !== d.type ) { return; }
	var s = function ( v ) { return 'string' === typeof v ? v.slice( 0, 300 ) : ''; };
	var login = '';
	try { var l = new URL( s( d.login ), APP ); if ( /^https?:$/.test( l.protocol ) ) { login = l.href; } } catch ( x ) {}
	var w = { lang: s( d.lang ).replace( /[^\w-]/g, '' ), mode: 'paper' === d.mode ? 'paper' : 'light', offline: s( d.offline ), retry: s( d.retry ), ended: s( d.ended ), go: s( d.go ), login: login };
	e.waitUntil( caches.open( CACHE ).then( function ( c ) { return c.put( WORDS, new Response( JSON.stringify( w ), { headers: { 'Content-Type': 'application/json' } } ) ); } ) );
} );
self.addEventListener( 'push', function ( e ) {
	var d = {};
	try { d = e.data ? e.data.json() : {}; } catch ( err ) { d = {}; }
	// Each kind, and each letter writer, has its own name (0.67.1): one notification no longer silently replaces another.
	var tag = 'string' === typeof d.tag && /^[a-z0-9-]{1,64}$/.test( d.tag ) ? d.tag : 'stubli-daily';
	var opts = { body: d.body || '', tag: tag, renotify: 'stubli-daily' !== tag, data: { url: d.url || APP } };
	if ( d.icon ) { opts.icon = d.icon; opts.badge = d.icon; }
	e.waitUntil( self.registration.showNotification( d.title || 'Stubli', opts ) );
} );
self.addEventListener( 'notificationclick', function ( e ) {
	e.notification.close();
	var url = ( e.notification.data && e.notification.data.url ) || APP;
	e.waitUntil( self.clients.matchAll( { type: 'window', includeUncontrolled: true } ).then( function ( list ) {
		for ( var i = 0; i < list.length; i++ ) { if ( list[ i ].url.indexOf( APP ) === 0 && 'focus' in list[ i ] ) { list[ i ].navigate( url ); return list[ i ].focus(); } }
		return self.clients.openWindow( url );
	} ) );
} );
