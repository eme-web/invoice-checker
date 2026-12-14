create table if not exists documents (
  id          integer generated always as identity primary key,
  kind        text not null check (kind in ('purchase_order', 'invoice')),
  doc_number  text not null,          -- PO number or invoice number
  po_number   text not null,          -- the PO this document belongs to
  vendor      text not null,
  raw_text    text not null,          -- what the model was given
  data        jsonb not null,         -- what the model extracted
  created_at  timestamptz not null default now()
);

create table if not exists flags (
  id          integer generated always as identity primary key,
  invoice_id  integer not null references documents (id),
  po_id       integer references documents (id),  -- null if no PO was found
  type        text not null,
  sku         text,
  basis       text not null,
  created_at  timestamptz not null default now()
);

create table if not exists decisions (
  id          integer generated always as identity primary key,
  flag_id     integer not null unique references flags (id),
  decision    text not null check (decision in ('approved', 'rejected')),
  reviewer    text not null,
  decided_at  timestamptz not null default now()
);
