RestroSoft - installable web app (PWA)

HOW TO RUN FOR THE CLIENT
1. Upload this whole folder to any HTTPS web host (Netlify Drop, Vercel, GitHub Pages, or the client's own hosting).
   A PWA must be served over https:// to be installable. Opening index.html straight from disk works as a normal web page only.
2. Open the https:// address on a phone, tablet or PC.
   Android Chrome : menu > Install app
   iPhone Safari  : Share > Add to Home Screen
   Desktop Chrome/Edge : install icon in the address bar
3. After the first load the app works offline.

DEMO LOGINS (PIN)
Rohit Verma (Admin) 1111 | Priya Nair (Manager) 2222 | Sunil Kumar (Cashier) 3333
Rahul Singh (Waiter) 4444 | Chef Imran (Kitchen) 5555

TABLE QR
Tables & QR > QR codes. The code opens  <your-https-address>/index.html#table-<id>  (guest menu, no login).
In this demo all data lives in the browser of each device, so a guest phone cannot reach the staff device's orders yet.
Use two tabs of the same browser to show the QR order arriving in the kitchen live.
