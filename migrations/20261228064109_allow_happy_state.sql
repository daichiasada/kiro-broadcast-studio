alter table public.kiros drop constraint kiros_state_check;
alter table public.kiros add constraint kiros_state_check
  check (state in ('idle','move','work','alert','happy'));
