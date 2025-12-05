# Hosting Migration Guide: Firebase → Hostinger

## Current Status

✅ **Code Migration Complete**: All Firebase Auth/Storage code has been migrated to Supabase  
⚠️ **Hosting Still on Firebase**: Your app is currently hosted at `clarifyit.app` via Firebase Hosting

## Migration Order (IMPORTANT - Follow This Order!)

### ❌ DO NOT Cancel Firebase Yet!

Your app is still live on Firebase Hosting. Keep it running until the migration is complete.

---

## Step-by-Step Migration Process

### Phase 1: Set Up Hostinger (Do This First)

1. **Sign up/Login to Hostinger**
   - Go to [hostinger.com](https://hostinger.com)
   - Purchase/configure hosting for `clarifyit.app`

2. **Configure Domain**
   - Point your domain to Hostinger's nameservers
   - Set up DNS records (A records, CNAME, etc.)
   - **Keep Firebase Hosting active during this step**

3. **Prepare Hostinger for Deployment**
   - Set up FTP/SFTP access or use Hostinger's file manager
   - Note your hosting directory path (usually `public_html` or similar)

---

### Phase 2: Build and Deploy to Hostinger

1. **Build Your App**
   ```bash
   npm run build
   ```
   This creates the `dist/` folder with your production-ready app.

2. **Upload to Hostinger**
   - Upload all files from the `dist/` folder to your Hostinger hosting directory
   - Ensure `index.html` is in the root of your hosting directory

3. **Configure Hostinger for SPA (Single Page Application)**
   - Since this is a React app, you need to configure URL rewriting
   - Create/update `.htaccess` file (if using Apache) or configure Nginx rules
   - Add this to `.htaccess`:
   ```apache
   <IfModule mod_rewrite.c>
     RewriteEngine On
     RewriteBase /
     RewriteRule ^index\.html$ - [L]
     RewriteCond %{REQUEST_FILENAME} !-f
     RewriteCond %{REQUEST_FILENAME} !-d
     RewriteRule . /index.html [L]
   </IfModule>
   ```

---

### Phase 3: Test on Hostinger

1. **Test with Temporary URL**
   - Use Hostinger's temporary URL (if available) or a subdomain
   - Test all functionality:
     - ✅ Authentication (Supabase)
     - ✅ OAuth flows (Google/Apple)
     - ✅ Storage (avatar uploads)
     - ✅ All app features

2. **Fix Any Issues**
   - If something doesn't work, fix it before switching DNS
   - Common issues:
     - Missing `.htaccess` for SPA routing
     - Incorrect file paths
     - Environment variables not set

---

### Phase 4: Switch DNS (The Big Switch)

1. **Update DNS Records**
   - Point your domain's A record to Hostinger's IP
   - Or update nameservers to Hostinger's nameservers
   - **DNS propagation can take 24-48 hours**

2. **Monitor Both Sites**
   - Keep Firebase Hosting active during DNS propagation
   - Some users will see Firebase, others will see Hostinger
   - This is normal during DNS propagation

3. **Wait for Full DNS Propagation**
   - Use tools like [whatsmydns.net](https://www.whatsmydns.net) to check propagation
   - Wait until all DNS servers point to Hostinger

---

### Phase 5: Cancel Firebase Hosting (Only After Everything Works)

1. **Final Verification**
   - ✅ All users can access the site on Hostinger
   - ✅ All features work correctly
   - ✅ No errors in console
   - ✅ OAuth redirects work (update Supabase redirect URLs if needed)

2. **Cancel Firebase Hosting**
   - Go to Firebase Console → Hosting
   - Remove/delete the hosting site
   - **Note**: This won't affect your Supabase setup (they're separate)

3. **Update Supabase Redirect URLs** (if needed)
   - Go to Supabase Dashboard → Authentication → URL Configuration
   - Ensure redirect URLs point to `https://clarifyit.app/auth-callback`
   - Remove any Firebase-related redirect URLs

---

## Important Notes

### What's Already Migrated ✅
- ✅ Authentication (Firebase Auth → Supabase Auth)
- ✅ Storage (Firebase Storage → Supabase Storage)
- ✅ All code dependencies

### What Still Uses Firebase ⚠️
- ⚠️ **Web Hosting** (Firebase Hosting) - Will be migrated to Hostinger
- ⚠️ **Custom Domain** (`clarifyit.app`) - Currently pointing to Firebase

### What You Can Do Right Now

**✅ Safe to do now:**
- Set up Hostinger account
- Build and test the app locally
- Prepare deployment files
- Configure Supabase OAuth providers

**❌ Don't do yet:**
- Cancel Firebase Hosting
- Change DNS before testing on Hostinger
- Remove Firebase project (you might need it for a while)

---

## Quick Checklist

- [ ] Set up Hostinger account
- [ ] Build app (`npm run build`)
- [ ] Upload to Hostinger
- [ ] Configure `.htaccess` for SPA routing
- [ ] Test on Hostinger (temporary URL or subdomain)
- [ ] Fix any issues found during testing
- [ ] Update DNS to point to Hostinger
- [ ] Wait for DNS propagation (24-48 hours)
- [ ] Verify everything works on Hostinger
- [ ] Update Supabase redirect URLs if needed
- [ ] Cancel Firebase Hosting (final step)

---

## Need Help?

If you encounter issues during migration:
1. Check browser console for errors
2. Verify file paths are correct
3. Ensure `.htaccess` is configured for SPA
4. Check Supabase redirect URLs match your domain
5. Test OAuth flows after DNS switch

