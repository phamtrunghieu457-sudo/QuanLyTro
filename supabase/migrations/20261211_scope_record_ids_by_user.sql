update public.rooms
set id = user_id::text || ':' || id
where user_id is not null
  and id not like user_id::text || ':%';

update public.tenants
set id = user_id::text || ':' || id
where user_id is not null
  and id not like user_id::text || ':%';

update public.invoices
set id = user_id::text || ':' || id
where user_id is not null
  and id not like user_id::text || ':%';
