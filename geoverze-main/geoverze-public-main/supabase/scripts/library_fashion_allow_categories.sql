-- Run once in Supabase SQL Editor (production) before seeding Fashion articles.
-- Safe: expands subject_category allow-list; does not delete Geography data.

alter table public.library_resources drop constraint if exists library_resources_subject_category_allowed;

alter table public.library_resources add constraint library_resources_subject_category_allowed check (
  subject_category in (
    'countries',
    'capitals',
    'flags',
    'landmarks',
    'physical',
    'oceans',
    'culture',
    'climate',
    'heritage',
    'basics',
    'streetwear',
    'fashion-trends',
    'fashion-gaming',
    'indian-streetwear'
  )
);

alter table public.library_collections drop constraint if exists library_collections_subject_category_allowed;

alter table public.library_collections add constraint library_collections_subject_category_allowed check (
  subject_category is null
  or subject_category in (
    'countries',
    'capitals',
    'flags',
    'landmarks',
    'physical',
    'oceans',
    'culture',
    'climate',
    'heritage',
    'basics',
    'streetwear',
    'fashion-trends',
    'fashion-gaming',
    'indian-streetwear'
  )
);