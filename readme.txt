=== Stubli ===
Contributors: celestinetan
Donate link: https://buymeacoffee.com/celestinetan
Tags: photos, photo-sharing, social, indieweb, webmention
Requires at least: 6.5
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 0.63.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

A kinder social network for everyone, on your own WordPress site. Share photos, follow friends, comment. No ads, no algorithm, no central server.

== Description ==

Stubli is an Instagram alternative for people who miss sharing with friends.

**Stubli is in beta.** Anyone is welcome to try it. The feedback button in the app goes straight to the people who make Stubli.

Stubli turns your WordPress site into a calm, familiar place for your photos and the people you like. If you know Instagram, you know where to tap. But everything lives on your own site, and Stubli sites talk to each other directly with RSS and Webmention.

**On your site**

* Photo posts and carousels of up to 20 photos or videos (videos up to a minute), with optional descriptions.
* Collections as folder tabs, captions with clickable links, and content notes that keep a photo softly blurred until someone chooses to see it.
* A journal (for everyone, or only you) and a guest book that people sign from their own Stubli.
* A Library: lend books, games, tools and more to people nearby. People who have a Stubli ask to borrow from their app; anyone else can ask with a private note.
* Your colour and reading mode (Light or Paper). The look works with any theme.

**The Stubli app at yoursite/app**

* Add it to your phone's home screen. Post, read and reply from there.
* Home: new photos from the people you follow, newest first. It ends with "That's everything for now".
* Discover: sites that the people you follow share publicly. No ranking, no algorithm.
* What's new: comments and guest book entries waiting for your OK, and notes from visitors.
* A daily summary at a time you choose, only when something is new, as a phone notification or by email. Never one per post.
* Letters: write to other Stublis like letters, not a chat. Letters from people you don't follow wait for your OK.
* Edit or delete your posts, bring your photos and videos from Instagram, and invite friends with links that make you follow each other.
* Yours to keep: download everything, your Library included, as one zip that opens offline, or move your whole Stubli to another WordPress site. The people who follow you come along.

**Kind by design**

* Friends only: tick friends among the people you follow and share some posts just with them. They're never on your public page.
* Comments, not likes, and no counts anywhere.
* Location details are removed from photos and videos before they're shared.
* Comments from people you follow, and the people they follow, show straight away. Everyone else waits for your OK. Blocking is quiet: they are never told.
* Take a break: pause comments and the guest book without deleting anything.
* At the end of the setup you choose whether to stay out of search engines and to ask AI crawlers to stay away (both suggested). You can change both later.
* No "Powered by" link: a small "Made with Stubli" link in your footer appears only if you turn it on.

== Installation ==

1. Your host must let you upload plugins (on WordPress.com, any paid plan) and let other websites reach yours. https://stubli.app/get-started/ lists hosts that work.
2. Install and activate Stubli.
3. Stubli's setup opens by itself: your name and photo, interests, colour, your people and your daily summary. When you finish, Stubli adds the free Webmention plugin from WordPress.org, which carries comments between sites.
4. On your phone, open yoursite/app and add it to your home screen.

== Frequently Asked Questions ==

= Is there a Stubli server? =

No. Your posts, comments and the list of people you follow stay on your own site. Following someone means your site reads their site's feed.

= Can I leave, or take everything with me? =

Yes. In the app, You → Settings and more → Yours to keep makes one zip with your photos and videos as they are on your site, your captions, journal, comments, guest book and the people you follow, as pages that open offline in any browser plus a data file. You → Settings and more → Move to another site copies your photos, journal, guest book, people and settings to a new WordPress site (for example your own server); your old site then points to the new one, and your followers' sites switch over by themselves.

Your photos and journal are ordinary WordPress posts. Uninstalling Stubli removes its own tables and settings but keeps your posts, photos, journal and guest book.

= Does Stubli work with my theme? =

Yes. Stubli brings its own look for your public pages and turns it on for new installs. You can switch it off under Settings → Stubli.

= Is this host Stubli-ready? =

Settings → Stubli has a check that tests everything Stubli needs in a few seconds.

== Third-party code ==

The Library's barcode reader (assets/app/isbn-scan.min.js) is built from parts of zxing-js/library (https://github.com/zxing-js/library), Apache License 2.0; the licence is in assets/app/isbn-scan-LICENSE.txt and the entry point in assets/app/isbn-scan-source.ts.txt.

== External services ==

Stubli connects to other websites only for the features below. Nothing is sent anywhere just because someone visits your site.

* **Sites you follow, comment on or invite.** Your site fetches their public feed and profile (address, name, photos) and sends comments by Webmention. These are other people's Stubli sites, chosen by you.
* **stubli.app feedback (only when you press Send).** The app's feedback form sends your note, your device type (for example "iPhone, Safari") and your Stubli version, and, if you ticked them, your site address and a screenshot, to stubli.app, the project's own site, so the people who make Stubli can read it. Privacy: https://stubli.app/privacy/
* **News from Stubli (only if you turn it on).** Once a day your site downloads a short list of notes from stubli.app. No site address or personal data is sent. stubli.app's privacy notice applies: https://stubli.app/privacy/
* **stubli.app host check (only when you press Check).** The host check asks stubli.app to try reaching your site, to tell you whether other sites can reach it. stubli.app receives your site's address. If you press "Check and send the result to the Stubli team", the results, your site's address, your Stubli and PHP versions and the host name you typed are sent as a host report. Privacy: https://stubli.app/privacy/
* **Videos you embed in a journal entry.** If you paste a YouTube or Vimeo link into a journal entry, visitors who open that entry load the video from YouTube (youtube-nocookie.com) or Vimeo. Nothing loads from them otherwise. YouTube: https://policies.google.com/privacy, Vimeo: https://vimeo.com/privacy
* **WordPress.org (once, when you finish the setup).** Stubli asks WordPress.org for the Webmention plugin and installs it, the same way Plugins → Add New does. You can also add it yourself.
* **Friends (only when you tick someone as a friend).** Your site gives that person's Stubli site a private key, and their site checks it back with yours. With the key, their reader can show your friends-only posts, and their app can show the things in your Library you keep for friends only. Untick them and the key stops working.
* **Notes (only when you send one, or someone leaves one).** A note you write goes from your site to the other person's Stubli site, which fetches it back from yours to check it really came from you; it gets your site's address, name and photo with it. Visitors without a Stubli can leave you a note with their name and a way to reach them; it's stored only on your site, seen only by you, and deleted after 90 days. Suggested privacy-policy text is added under Settings → Privacy.
* **Asking to borrow (only when you ask, or answer).** When you tap Ask to borrow, your site tells the lender's Stubli site that a request is waiting, and their site fetches it from yours: which thing, your note, your name, site address and profile photo. Their answers (yes with their hand-over line, not now, it's back) travel back the same way. Nothing goes anywhere else.
* **Libraries of people you follow (only when you open one).** When you tap Library next to someone under People, your site asks their Stubli site for its Library (with their friend key, if they gave you one). Their site sees your site's address.
* **Find in Libraries (only when you search).** Your site asks the Stubli sites of the people you follow (with their friend key, if they gave you one) and of the people they follow publicly for their Library, and searches it on your site. Those sites see your site's address, never what you searched for. Your site keeps each answer for an hour.
* **Moving your Stubli (only when you paste a move link).** Your new site downloads your posts, photos, videos, journal, guest book, Library, people and settings from your old site, using the move link you made there. The link works for 7 days and only for that.
* **Open Library (only when you add a book to your Library by its barcode or ISBN, or tap Pick a cover from Open Library).** Your site asks Open Library (openlibrary.org, run by the Internet Archive) for the book's title, author, year and cover, sending only the book's ISBN, or, to pick a cover, the title and author you typed. While you choose, your own browser shows the covers straight from covers.openlibrary.org. Your site keeps a copy of the cover you pick in your media, so visitors load it from your site, never from Open Library. Privacy: https://archive.org/about/terms.php
* **Phone notifications (only if you turn them on).** The daily summary is sent through your phone browser's own push service (for example Apple, Google or Mozilla), encrypted end to end so the service can't read it.

== Screenshots ==

1. One account, many grids. Sort your photos into collections; each one is a grid of its own.
2. No company in the middle. Each Stubli is its own WordPress site, and sites talk to each other directly.
3. A feed that ends. Newest first from the people you follow, with no algorithm, likes or counts.
4. You decide who's in. Friends-only posts, and comments from anyone outside the people you follow (and the people they follow) wait for your OK.
5. Yours to keep. Download everything, or move your whole Stubli to another site; the people who follow you come along.

== Source code ==

Everything in this plugin is the readable source: the PHP, the app (assets/app/app.js and app.css) and the look (look/assets) are written by hand and shipped as they are. Nothing is compiled, bundled or minified, and there is no build step. The public repository, with the full history, is https://github.com/celestinetan/stubli-plugin

== Changelog ==

= 0.63.0 =
* App: tap the name of someone you follow to see their page inside the app: their picture, bio and recent photos, with the bottom bar still there. Tap a photo to see it larger and comment. Their Journal, Guest book, Favourites and Library open on their own site.

= 0.62.1 =
* A quieter look: every tab is the same calm colour and always shows its name, in normal capitals, and the row slides sideways on a phone. Collection tabs can have up to 10 characters. Visitors see your page in the Light or Paper you chose.

= 0.62.0 =
* Library: Find in Libraries. Search the Libraries of the people you follow, and the people they follow, from the top of your Library in the app. Tap a result to ask to borrow it, or to follow the person first.
* People: Discover shows suggestions again when two or more sites had to be asked at once.

= 0.61.3 =
* App: pulling down to refresh Home takes a shorter pull, and Stubli's little face shows when you have pulled far enough.
* App: the sign-in screen's button now says Sign in, and the iPhone steps for adding Stubli to your Home Screen match today's Safari (⋯, then Share).

= 0.61.2 =
* App: opens fast, and offline it opens with your feed from last time. The app keeps only its own files on your phone, never your posts or letters; signing out clears what it kept.
* App: pull down at the top of Home to refresh it.
* App: no more page bounce, the status bar follows Light or Paper, Send on a letter stays above the keyboard, and the app's icon shows how many letters are waiting (where the phone supports it).
* App: when your session ends, the app asks you to sign in again in its own look, then brings you back.

= 0.61.1 =
* App: drag the photo options sheet down to close it. Tab stays inside it while it's open, and Escape closes it.
* App: going back returns to where you were on the screen. Tap the tab you're on to go back to its top.

= 0.61.0 =
* Setup: when the first questions were answered before Stubli was added (Stubli Setup on stubli.app), the app's setup opens at Your people with suggestions ready.
* The Stubli look: Make your Stubli asks the questions first, then connects your site and sets Stubli up for you (used on stubli.app).
* Stubli Setup's one-time key: if it is ever left on your site (a closed tab, a lost connection), Stubli deletes it by itself after 15 minutes.
* Added Stubli by hand after answering on stubli.app? Your name, collections and colour come along into the app's setup.

= 0.60.0 =
* Home: unfollow someone straight from one of their posts. Tap ⋯ next to their name, and Stubli asks first. Nobody is told.

= 0.59.0 =
* Privacy: Tools → Export Personal Data and Erase Personal Data now find letters by the email address wherever it appears in "how to reach you", in any letter case. The suggested privacy-policy text now also covers the guest book and other Stublis.

= 0.58.3 =
* Privacy fix: a photo's location and other camera details are now removed on every host. On hosts whose image library is Imagick, photos could keep them.

= 0.58.2 =
* Unfollow someone: in People, under each person you follow, or from "You're following" when you tap Follow on their page. Nobody is told.
* A site you follow keeps its current name and picture. If another site's picture no longer loads, the first letter of the name shows instead.
* Photos of posts in the bin no longer appear in Jetpack's image sitemap.

= 0.58.1 =
* Ready for WordPress 7.2. Photos added in the WordPress Media Library are turned the right way up again: 7.2 resizes them in the browser, and the full-size photo could stay sideways.

= 0.58.0 =
* Link in bio: add one link under your bio on Edit page, for your shop, newsletter or website. It also lets Mastodon and similar sites check that the website is yours.

= 0.57.2 =
* On stubli.app only: feedback copies can go to any address set in Settings → Stubli, which also shows whether the last copy went out. Nothing changes on your own Stubli.

= 0.57.1 =
* On stubli.app only: each feedback note is also emailed to the Stubli team's inbox, hello@stubli.app, so no note waits unseen. Nothing changes on your own Stubli.

= 0.57.0 =
* Any colour: besides the five colours, pick your own for buttons and tabs with your phone's colour picker. If it would make text hard to read, Stubli darkens it a little and tells you.
* Switching back to Moss in the app now shows it straight away.

= 0.56.0 =
* Letters now look like letters: each one on its own sheet of lined paper, cream for theirs and white for yours, with who wrote it and when. Write back opens a page of its own, with the letter you're answering quoted underneath.

= 0.55.1 =
* Letters are now written and read in the same font as the rest of the app, which is easier to read on a phone.

= 0.52.3 =
* Behind the scenes: this list now shows the newest changes only, so WordPress.org shows it whole. Every older version is in changelog.txt, in the plugin.
