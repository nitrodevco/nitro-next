# Serving the client and the imager with nginx

For a server where you run nginx yourself. Turbo's installer for Linux (`scripts/linux`) sets the same up with
Caddy, and then there is nothing to do here.

A Turbo hotel builds the client and [the imager](imager.md) itself, from the repository staff choose on its
panel's **Client** page (Turbo's `docs/client-releases.md`). It puts the client in a folder, and a service
beside the hotel runs the imager at `127.0.0.1:3030`. nginx gives both an address:

```
browser ──https──▶ nginx ─┬─ /          the client's folder
                          └─ /imager/   127.0.0.1:3030
```

The examples use `play.example.com` and `/var/www/play`. Put your own in their place.

## The site

Create the folder, owned by the user the hotel runs as (`turbo` here) and readable by nginx:

```sh
sudo install -d -o turbo -m 755 /var/www/play
```

Save this as `/etc/nginx/conf.d/play.conf`:

```nginx
# What the build names after its contents a browser may keep; the rest it asks for again, so that a
# reload gets the new client.
map $uri $client_cache {
    default no-cache;
    "~^/assets/.+-[A-Za-z0-9_-]{8}\.(js|css|woff2)$" "public, max-age=31536000, immutable";
}

server {
    listen 80;
    listen [::]:80;
    server_name play.example.com;

    gzip on;
    gzip_vary on;
    gzip_types text/css text/javascript application/javascript application/json;

    location / {
        root /var/www/play;
        index index.html;
        # No page in the place of a file that is gone: a browser would keep it as that file.
        try_files $uri $uri/ =404;

        add_header Cache-Control $client_cache;
        # The pages that may show the client in a frame: the hotel's site and its panel.
        add_header Content-Security-Policy "frame-ancestors https://example.com https://admin.example.com";
    }

    # ^~: a rule of your own for .png or .gif files would take the badges otherwise.
    location ^~ /imager/ {
        # The / after the port takes /imager off: the imager gets /avatar?figure=... and /badge/....
        proxy_pass http://127.0.0.1:3030/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
}
```

Check it, load it, and have certbot add the certificate and the redirect to https:

```sh
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d play.example.com
```

The name has to point at this server by then. Hotel pages are https, and a browser loads no http client or
images into those.

Then, on the panel's **Client** page:

1. **Targets → Add a target**: protocol **Folder**, remote path `/var/www/play`, public URL
   `https://play.example.com`. Press **Build and deploy**.
2. Have systemd, or what else runs your daemons, keep `node scripts/imager/serve.mjs` running in the
   server's folder, as the user the hotel runs as: that is the imager's service ("The imager" in Turbo's
   `docs/client-releases.md`). Then turn the **Imager** on and give it the address
   `https://play.example.com/imager`.

The hotel's gamedata and websocket need an address too. Those are the server's own: see Turbo's docs.

### The imager at a name of its own

Leave the `/imager/` block out of the site above, and give the imager a site like this, with a certificate for its
name:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name imager.example.com;

    location / {
        proxy_pass http://127.0.0.1:3030;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
}
```

## Check it

```sh
curl -I https://play.example.com/               # 200, Cache-Control: no-cache
curl https://play.example.com/imager/health     # "ok":true
```

Then open `https://play.example.com/imager/avatar?figure=hd-180-1.ch-210-66.lg-270-82.sh-290-80&action=wav`.

| Symptom | Look at |
| --- | --- |
| `403` or `404` for the client | Nothing is deployed yet, or nginx's user can't read the folder or one above it. |
| `502` for the imager | Its service isn't running, it is off on the **Client** page, or it listens at another port (`IMAGER_PORT`). `curl http://127.0.0.1:3030/health` on the server asks it without nginx. |
| Every avatar is `Cache-Control: no-store` | The imager doesn't find its libraries: its log names them. |

## Behind a CDN

The client's page is `no-cache` and the imager says for each image how long it may be kept: a week for an
avatar, a day for a pet or furniture, an hour for a badge, and not at all for an image that misses a part. Have the
CDN follow those headers, and cache the imager by the full url, query string included. With Cloudflare, set SSL/TLS
to **Full (strict)**, and give the hotel's target its zone, so that a deploy purges what changed.

## An imager without a hotel that builds it

The imager can run from a checkout of this repository. It needs Node.js 24 with corepack and about 1 GB of memory
(less with a lower `IMAGER_MAX_LIBRARIES`). In the checkout, `/srv/nitro-next` here:

```sh
corepack yarn workspaces focus @nitrodevco/nitro-imager
corepack yarn workspace @nitrodevco/nitro-imager build
cp packages/nitro-imager/.env.example packages/nitro-imager/.env   # then set the urls
```

Leave `IMAGER_HOST` at `127.0.0.1`, so that only nginx reaches it. This unit, saved as
`/etc/systemd/system/nitro-imager.service`, keeps it running as the user that owns the checkout. `which node` says
what to put for `/usr/bin/node`:

```ini
[Unit]
Description=The hotel's imager
Wants=network-online.target
After=network-online.target

[Service]
User=turbo
WorkingDirectory=/srv/nitro-next/packages/nitro-imager
ExecStart=/usr/bin/node --enable-source-maps dist/main.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```sh
sudo systemctl enable --now nitro-imager
journalctl -u nitro-imager -f    # "Imager listening on http://127.0.0.1:3030"
```

To update it, pull, run the first two commands again, and `sudo systemctl restart nitro-imager`. The client finds it by
`badge.asset.group.url` and `group.badge.url` in the hotel's external variables ([Imager](imager.md)).
