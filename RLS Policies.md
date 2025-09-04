RLS Policies Applied to Storage Objects

Below are the policies that currently exist on the storage.objects table (output from list_policies for the storage schema):

Policy: “Users can upload their own documents” – INSERT – Roles: public – Check: bucket_id = 'documents' and the first path segment equals the authenticated user id.
Policy: “Users can upload their own documents flreew_0” – SELECT – Roles: public – Definition: same check as above.
Policy: “Users can upload their own documents flreew_1” – INSERT – Roles: public – Check: same as above.
Policy: “Users can upload their own documents flreew_2” – UPDATE – Roles: public – Definition: same check as above.
Policy: “Users can upload their own documents flreew_3” – DELETE – Roles: public – Definition: same check as above.
These policies enforce that only the owner (matching auth.uid()) can read, write, update, or delete objects in the documents bucket.

