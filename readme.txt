=== Stubli ===
Contributors: celestinetan
Donate link: https://buymeacoffee.com/celestinetan
Tags: indieweb, webmention, photo-sharing, instagram, social-network
Requires at least: 6.5
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 0.87.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Share photos with friends from your own WordPress site. A calm Instagram alternative with no ads and no algorithm, made for people who miss sharing.

== Description ==

**Stubli lets you share photos with friends from your own WordPress site.** It is for people who like Instagram's familiar feel but want something calmer and their own: no ads, no algorithm, no like counts, and no company server in the middle. If you know Instagram, you know where to tap.

Stubli suits anyone with a WordPress site and a few people they'd like to share with: family, friends, a hobby group, or a small community. Everything you post stays on your site. Stubli sites follow each other directly with RSS and Webmention.

**Stubli is in beta.** Anyone is welcome to try it. The feedback button in the app goes straight to the people who make Stubli.

Stubli turns your WordPress site into a calm, familiar place for your photos and the people you like.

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

Yes. In the app, Profile → Settings → Download your photos and words makes one zip with your photos and videos as they are on your site, your captions, journal, comments, guest book and the people you follow, as pages that open offline in any browser plus a data file. Profile → Settings → Move to another site copies your photos, journal, guest book, people and settings to a new WordPress site (for example your own server); your old site then points to the new one, and your followers' sites switch over by themselves.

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
* **Anonymous counts (only if you turn them on).** Off unless you say yes in setup, on the one card that asks on Home, or in Settings. Once a week your site sends stubli.app a random number made on your site, your Stubli, WordPress and PHP versions, your site's language, whether it's on WordPress.com, which parts of Stubli are on, your reading mode, whether setup is finished, and rough counts of posts in the last 7 days and of people you follow, in bands (such as 1-5). No site address, names, emails, posts, photos or visitor data are sent, and stubli.app doesn't keep your server's network address. Weekly rows are kept for 12 months, and the totals are public on stubli.app. Turning it off, or deleting Stubli, stops it and deletes the random number. You can see exactly what's sent in the app, under Profile → Settings. Privacy: https://stubli.app/privacy/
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
* **Phone notifications (only if you turn them on).** The daily summary, letters, comments from people you follow and Library requests are sent through your phone browser's own push service (for example Apple, Google or Mozilla), encrypted end to end so the service can't read them.

== Screenshots ==

1. One account, many grids. Sort your photos into collections; each one is a grid of its own.
2. No company in the middle. Each Stubli is its own WordPress site, and sites talk to each other directly.
3. A feed that ends. Newest first from the people you follow, with no algorithm, likes or counts.
4. You decide who's in. Friends-only posts, and comments from anyone outside the people you follow (and the people they follow) wait for your OK.
5. Yours to keep. Download everything, or move your whole Stubli to another site; the people who follow you come along.

== Source code ==

Everything in this plugin is the readable source: the PHP, the app (assets/app/app.js and app.css) and the look (look/assets) are written by hand and shipped as they are. Nothing is compiled, bundled or minified, and there is no build step. The public repository, with the full history, is https://github.com/celestinetan/stubli-plugin

== Changelog ==

= 0.87.0 =
* Journal entries in a collection no longer look like photos. Each one is a sheet of paper: its photo with the title under it, or its title and first lines, and the word Journal below. The same on your page and in the app.
* App: tap a photo on a friend's profile and you scroll through photos only, as on your own. Tap a journal entry and it opens by itself.
* App: more space between posts, and "This week" in the Latest box lines up when the newest post has no photo.

= 0.86.1 =
* App: a photo in a friend's post no longer shows as a strip over an empty box while it loads; the small picture from the grid shows until the large one has come.
* App: the Latest box on a profile shows the newest post by date, writes "…" and other signs properly, and leaves out the grey square when a post has no photo.
* App: no blank gap under a photo whose post has no words, and Journal, Guest book and Favourites wait with rows, not photo shapes.

= 0.86.0 =
* App: one design for every profile. Your Profile and your friends' profiles now look like the page visitors see: the cover on a card with the cards about you behind it, the Latest box, tabs with their names written out, and two photos across with the month and name under each.
* App: the cards about someone are in the colour they chose for their page. Everything you tap stays Stubli green.

= 0.85.0 =
* Comments and guest book entries you send are signed with your Stubli's name, not your WordPress login name.
* App: an existing blog's older posts with a photo now show on Profile too, as they do on your page. A tap opens them there.
* App: accepting an invite asks by name ("Follow each other with Anna?"), with the address below.
* App: after moving to another site, anything that couldn't be copied is named, with a link to it on the old site.
* App: opening it asks your site for less. Setup and New post count your collections correctly, and an entry only you can see says Saved, not Published.
* Links to your Stubli show a picture and a title when you send them to someone, on hosts where nothing else adds them. Posts behind a password or a content note show neither photo nor words.
* Safer: a limit on failed friend requests, and deleting Stubli leaves fewer settings behind.

= 0.84.1 =
* App: Support Stubli in Settings opens Buy Me a Coffee straight away, without a screen in between.

= 0.84.0 =
* App: names you may know from Instagram. You is now Profile, Edit page is Edit profile, Share is Share profile, and Settings and more is Settings.
* App: Comment and Share, with their icons, sit under every post. Share opens your phone's own share menu with a link to the post. Friends only posts have no Share.
* App: the ⋯ on your own post has Delete, with the same question and Undo as before.
* App: Settings is a short list in groups. Who can comment and Take a break are there now too, not only in the WordPress dashboard.

= 0.83.0 =
* App: People is now called Following, with its name next to the icon at the top right. It opens straight on the list of everyone you follow; tap a name to visit.
* App: inviting a friend, following by address and sharing Stubli are behind the + at the top of Following. Adding someone as a friend is behind the ⋯ next to their name.

= 0.82.0 =
* App: the bar at the bottom now floats, rounded and a little see-through, so your photos show softly behind it.
* Setup on a blog that already has posts or pages now says what changes (your home page, the comment form) and what stays (your posts, their addresses, your comments).
* Posts without a photo, such as those from before Stubli, are listed in your Journal, with their own title.
* With Stubli's look switched off, your blog's own comment form works again.

= 0.81.1 =
* A post with a password stays private with Stubli's look on: only its title and the password box show until the password is given, and it's left out of your page, your journal, your feed's photos and what friends' apps see. Please update if you have such posts.
* Setup no longer hides an existing blog from search engines. A site with its own posts or pages keeps the setting it has; a new Stubli still starts hidden.
* App: comments under a friend's post now show for sites with readable addresses, which is most of them.

= 0.81.0 =
* App: putting Stubli on your home screen is now a step of its own, right after setup: one picture and the steps for the phone in your hand. On Android, browsers that allow it show one button instead.
* App: "Your first day" shows on Home straight after setup, with the home screen first.

= 0.80.1 =
* App: renaming a collection is clearer. The second name is now "Short name for its tab", it's optional, and the line under it shows what the tab will say as you type. If something needs fixing, what you typed stays.

= 0.52.3 =
* Behind the scenes: this list now shows the newest changes only, so WordPress.org shows it whole. Every older version is in changelog.txt, in the plugin.
