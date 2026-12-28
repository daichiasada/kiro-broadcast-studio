alter table public.events drop constraint events_type_check;
alter table public.events add constraint events_type_check
  check (type in ('add_cm_slot','gateway_spike','cm_aired','program_aired','program_delivered','news_flash'));
