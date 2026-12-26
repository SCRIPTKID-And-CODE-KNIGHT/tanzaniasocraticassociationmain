# Admin dashboard

The admin console groups existing tools by workflow and provides searchable navigation. The overview counts registered school records, participation confirmation records, published general-result records and pending result submissions. Counts are live Supabase queries. An unavailable count is shown as a dash and can be refreshed.

## Access and deployment

1. Confirm that at least one intended administrator already has an admin role in the database. Provision future roles through a trusted database or server-side process.
2. Deploy the updated `assign-all-admins` Edge Function to the project. It returns HTTP 410 and performs no role changes.
3. Apply `20261226000100_restrict_user_roles_writes.sql`. It removes direct client write privileges on `user_roles` and removes the automatic first-user admin trigger. Existing role records remain unchanged.
4. Deploy the web application. All admin routes share a session and `has_role` check. Database row-level security remains responsible for protecting data and mutations.

The migration removes direct role writes for authenticated users, including admins. Any future role-management UI needs a separately authorized server-side implementation. Review existing role assignments separately if the retired bulk endpoint may have been used.

## Verification

- Sign in as an existing admin and open `/admin`. Check each count against the corresponding table and test refresh, search and section navigation.
- Open each admin route with a signed-out account and a non-admin account. Confirm access is denied.
- Confirm a non-admin cannot read or mutate protected data directly through the database API. Check the applicable row-level security policies for each workflow.
- Confirm the retired Edge Function returns 410 and a client cannot insert or update a role.
- Confirm normal signup no longer creates an admin role on a fresh project.
