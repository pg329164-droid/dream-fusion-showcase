# Dream Fusion Showcase

Create a streetwear e-commerce homepage like Bonkers Corner with oversized t-shirt grid

oversized graphic t-shirt mockup studio lighting

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/1155e43a-0026-553d-8a94-587942383c5e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

To open the local site on a phone, connect the phone and computer to the same
Wi-Fi network, then open the **Network** URL printed by Vite (for example,
`http://192.168.1.23:3000`). In Supabase, add that address with `/auth/callback`
and `/reset-password` to **Authentication → URL Configuration → Redirect URLs**.
The phone's sign-in and reset emails must use this network URL; `localhost`
always refers to the device opening the link. If your computer's network
address changes, update the Supabase URLs to match.

## Supabase store setup

Apply the migrations in filename order to the Supabase project:

```sh
supabase link --project-ref eeitbwpziamnnvpjzxjn
supabase db push
```

The new project starts with an empty catalog and no customer accounts; existing
products and accounts are not copied automatically. Create an account and add
the products to sell before testing checkout. To grant the first admin role,
replace the email below with the account created for the store administrator
and run it in the Supabase SQL Editor:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'::public.app_role
from auth.users
where email = 'your-admin-email@example.com'
on conflict do nothing;
```

The order migration adds transactional order placement and cancellation
functions, and restricts order reads and status updates with row-level security.
Only accounts with an `admin` role can update order status.

## Email verification codes

The signup page asks users for a 6-digit email verification code. In Supabase,
configure custom SMTP under **Authentication → Emails → SMTP Settings**, then
edit the **Confirm sign up** template to include `{{ .Token }}`. Supabase's
default email template may send a confirmation link instead of a code, and
custom templates cannot be saved until custom SMTP is configured. Keep email
confirmation enabled; disabling it bypasses verification.

Password recovery sends a Supabase recovery link to `/reset-password`. Add the
application URL ending in `/reset-password` to **Authentication → URL
Configuration → Redirect URLs** in Supabase.

Signup confirmation links and email sign-in links return through
`/auth/callback`. Add the application URL ending in `/auth/callback` to the same
Redirect URLs allow-list, including the production URL when deployed.

## Vercel deployment

Import `pg329164-droid/dream-fusion-showcase` into Vercel. The package name is
`dream-fusion`, and the project builds with `npm run build`. Add the variables
listed in `.env.example` to the Vercel project settings for the environments
you use. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only; never expose it with a
`VITE_` prefix or commit its value. After deployment, add the production
`/auth/callback` and `/reset-password` URLs to the Supabase redirect allow-list.
