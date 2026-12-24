# campus-war
# Campus Wars
1. Upload all files (including the hidden .github folder) to a new GitHub repo.
2. Open Actions > Build APK and wait for the run to finish.
3. Download campus-wars-apk, unzip it and install app-debug.apk.

Spot coordinates are approximate: edit SPOTS in www/index.html. The map needs internet.

## Your college map
In Google My Maps choose the menu > Export to KML/KMZ > tick "Export as KML". Save it as www/campus.kml. Points become departments and the first polygon becomes the clear (unfogged) area.

Icons: Lorc and Delapouite, https://game-icons.net, CC BY 3.0.

## Google login setup
1. Create a Supabase project and run supabase.sql in its SQL Editor.
2. In Google Cloud, create an OAuth client of type "Web application". Add https://YOUR-PROJECT.supabase.co/auth/v1/callback as a redirect URI.
3. In Supabase > Authentication > Providers > Google, paste the client ID and secret.
4. In Authentication > URL Configuration, add campuswars://login to Redirect URLs.
5. Put the project URL and anon key in www/config.js and push.
