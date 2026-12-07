# WordPress and Elementor hardening

Most WordPress compromises come through an outdated plugin, a weak or reused admin password, or a leftover file. Work down this list.

## Updates and inventory

- Keep WordPress core, every plugin and every theme updated. Turn on automatic updates for minor core releases and for plugins you trust.
- Delete plugins and themes you do not use. Deactivated code can still be attacked.
- Install only from the official directory or the vendor. Never use "nulled" paid plugins.
- Use a PHP version that still receives security fixes.

## Accounts

- Give each person their own account with the lowest role that works. Few administrators.
- Require two-factor sign-in for administrators and editors with a maintained two-factor plugin.
- Long unique passwords from a password manager. No account named `admin`.
- Remove accounts of people who have left, and revoke unused application passwords.
- Limit sign-in attempts with a maintained login-limiting or security plugin, and at the host or CDN (see [rate-limits.md](rate-limits.md)).

## wp-config.php

```php
define('DISALLOW_FILE_EDIT', true);   // no theme or plugin editor in the dashboard
define('FORCE_SSL_ADMIN', true);      // admin over HTTPS only
define('WP_DEBUG', false);            // never true on a live site
define('WP_DEBUG_DISPLAY', false);
```

- Replace the authentication keys and salts with fresh ones from the WordPress.org secret key service if they are missing, old or were ever exposed. Everyone is signed out when you do.
- `DISALLOW_FILE_MODS` also blocks installing and updating plugins from the dashboard, including automatic updates. Use it only when updates are deployed another way.
- The database user needs rights on the site's own database only.

## Files and server

Typical permissions are 755 for directories, 644 for files and 600 or 640 for `wp-config.php`.

Block PHP from running in the uploads folder with an `.htaccess` file in `wp-content/uploads` (Apache 2.4):

```apache
<FilesMatch "\.(php|phtml|phar)$">
  Require all denied
</FilesMatch>
```

Protect the configuration file in the site's root `.htaccess`:

```apache
<Files wp-config.php>
  Require all denied
</Files>
```

- Remove `readme.html`, old backups, database dumps, `phpinfo` files and installer scripts from the web root.
- Make sure `wp-content/debug.log` does not exist on the live site or cannot be fetched.
- Turn off directory listing (`Options -Indexes`).
- Set the security headers in [headers.md](headers.md).

## XML-RPC and user enumeration

If nothing uses XML-RPC (the mobile app and some older integrations do), block `xmlrpc.php` at the server or CDN. In code, this turns off its authenticated methods:

```php
add_filter('xmlrpc_enabled', '__return_false');
```

The REST API lists the usernames of authors to anyone. To hide that list from visitors who are not signed in:

```php
add_filter('rest_endpoints', function ($endpoints) {
    if (!is_user_logged_in()) {
        unset($endpoints['/wp/v2/users'], $endpoints['/wp/v2/users/(?P<id>[\d]+)']);
    }
    return $endpoints;
});
```

Put snippets in a small site plugin or the child theme, not in a parent theme that updates will overwrite.

## Elementor and custom HTML

- The HTML widget runs whatever is pasted into it, scripts included. Only administrators and editors can save unfiltered HTML on a single site; keep both roles to people you trust, and limit who can edit with Elementor in its role settings.
- Review any script pasted into a block: where it loads from, and what it reads from the page.
- Form blocks that post to an outside form service keep that service's public access key in the page, which is expected. Turn on the service's domain restriction and spam protection if it has them, add a honeypot field, and never put a private or secret key in a block.
- Do not print request parameters into the page from a block's script without escaping them.

## Backups and monitoring

- Automatic daily backups of files and database, stored away from the server, with a restore you have tested.
- A maintained security plugin or the host's scanner to watch for changed core files and known-vulnerable plugins.
- A maintained activity log plugin for sign-ins and changes, with IP addresses (see [logging.md](logging.md)).
- A CDN or web application firewall in front of the site for bot and flood protection.

## After a compromise

Take a backup of the hacked state for analysis, put the site in maintenance mode, change every password and the salts, replace core, plugin and theme files with fresh copies, remove unknown admin users and files, check scheduled tasks and the database for injected content, then find and close the way in before going live again.
