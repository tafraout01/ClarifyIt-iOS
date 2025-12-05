# Hostinger Deployment Guide

This project is now web-only and ready to be hosted as a single-page application (SPA) on an Apache-powered Hostinger VPS.

## Prerequisites

- Node.js 18+ and npm installed locally.
- SSH access to your Hostinger VPS (user with write access to the web root).
- Apache with `mod_rewrite` enabled on the server.
- Supabase environment variables already present in your `.env` file (no changes required for this migration).

## 1. Build the production assets

```sh
npm install
npm run build
```

This outputs the static bundle to the `dist/` directory. The `.htaccess` file at the repo root must be uploaded alongside the compiled assets.

## 2. Deploy using SCP (simple one-off uploads)

```sh
scp -r dist/* .htaccess user@your-server.example.com:/var/www/clarifyit
```

- Replace `user@your-server.example.com` with your SSH user and hostname/IP.
- Replace `/var/www/clarifyit` with the Apache document root for the site.
- Run the command from the repository root after `npm run build`.

## 3. Deploy using rsync (recommended for repeat deployments)

```sh
rsync -avz --delete dist/ user@your-server.example.com:/var/www/clarifyit/
scp .htaccess user@your-server.example.com:/var/www/clarifyit/.htaccess
```

The `--delete` flag removes files on the server that no longer exist locally, keeping the deployment clean.

## 4. Optional helper script

Use `scripts/deploy-hostinger.sh` to wrap the rsync workflow:

```sh
./scripts/deploy-hostinger.sh user@your-server.example.com /var/www/clarifyit
```

The script validates arguments, runs `npm run build`, syncs the `dist/` directory, uploads the `.htaccess`, and prints the deployment summary.

## 5. Post-deployment checks

1. Ensure Apache has `AllowOverride All` set for your document root so `.htaccess` rewrites take effect.
2. Confirm the Supabase environment variables on the VPS match your local `.env` file.
3. Visit the site in a browser and refresh/deep-link to a client-side route to verify React Router rewrites work.

## Manual server tasks

- Configure your domain's DNS records (A/AAAA) to point to the Hostinger VPS.
- Update the Apache virtual host to use the target domain and document root (enable HTTPS with Let's Encrypt/Certbot if needed).
- Restart Apache after changing virtual host or rewrite settings: `sudo systemctl restart apache2`.
- Optionally configure automated deployments (e.g., cron + git pull) using the steps above as a reference.

Once these steps are complete, the web build will serve correctly from the Hostinger environment while retaining all Supabase integrations.

