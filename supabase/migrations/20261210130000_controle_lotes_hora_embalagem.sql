ALTER TABLE public.controle_mofo_pacotes
  ADD COLUMN hora_embalagem time NULL;

COMMENT ON COLUMN public.controle_mofo_pacotes.hora_embalagem IS
  'Hora local em que o pacote foi embalado, no dia da produção.';

-- Horas lidas no rótulo impresso (ao lado do lote). Foto ilegível fica em branco.
UPDATE public.controle_mofo_pacotes AS pacote
SET hora_embalagem = leitura.hora::time
FROM (
  VALUES
    ('230ef3e0-02df-4190-8503-2406dfa47c8e', '14:42'),
    ('49904ba1-b966-4be7-846d-91303afc0e0f', '07:56'),
    ('5a7b9b80-bb72-41e8-9039-40add3e85aa3', '10:44'),
    ('f772691e-10b6-4191-aeb9-712fdbbd1b3b', '14:21'),
    ('a36d0197-4c0f-472e-932d-4ed0dacbc8ed', '08:30'),
    ('762a38f6-fe47-4d87-85e7-3feef98ddc0a', '16:53'),
    ('36d90ef6-52f2-4ccf-884a-8f7f12134f52', '18:51'),
    ('db1860c9-0e19-4b63-96a5-b26cdf9d575e', '14:22'),
    ('d3524035-e1d5-437f-bcdf-e22c04a661f9', '15:22'),
    ('55c1edb2-f996-4caa-b87f-e89d607fbfb0', '04:34'),
    ('a84ce8d3-d7dc-48ec-9020-6ef61b1c3a5a', '14:39'),
    ('ae44acd6-9571-4219-9b2c-6add36e771a4', '08:56'),
    ('b60dfb30-d996-476b-8e6f-111731ee32b7', '13:46'),
    ('2dc75726-9c34-452a-84a0-afa445aef72f', '17:06'),
    ('83ce814b-69f5-42fa-afbd-b9f4a7a78a54', '08:49'),
    ('c8a8aa8e-d61c-4d40-8b29-d9a01e59f42b', '22:40'),
    ('76e5f847-c26b-4c31-aa7b-3275ffa29481', '18:57'),
    ('877799d9-4a5a-4275-bee5-be1774533615', '15:53'),
    ('44899c20-9a86-46b0-a7d7-57c35fe80f7b', '16:40'),
    ('fb714890-e04d-4938-bc99-4975b22ec82f', '10:58'),
    ('4c7705bd-9952-473f-9e44-8c1ca0c81d96', '01:44'),
    ('b513a79f-3bde-43d0-a8b0-66fc9a246e87', '07:07'),
    ('b1107af6-05be-4820-bb59-9db6c9434f3b', '07:46'),
    ('4b2d02e2-d1b4-49b4-a6a1-eb0bd6ed1560', '14:43'),
    ('e34e398c-7695-4294-8924-dabe47132b1f', '03:12'),
    ('6dee4097-f292-470e-a57f-4fe6e84a9037', '12:41'),
    ('1d4e8656-9a59-4778-9814-81b2538f0d84', '14:50'),
    ('4f817580-ed77-4ca9-b515-46d8de81669e', '11:20'),
    ('449743bd-534b-4cec-9637-93e0fdd41da0', '11:48'),
    ('9c7bbafe-c155-42d2-a142-534839b2bdca', '20:00'),
    ('5ad2a28b-942f-472a-86fd-2122f8950357', '22:31'),
    ('0cb99129-0d82-42c4-8b49-0b119e7dd2c4', '22:15'),
    ('4330ff6b-6ec8-4896-a7a4-2921aa6bdfe6', '23:45'),
    ('2ab1c5d3-1b41-4310-af35-29a9e488f232', '03:45'),
    ('4a5e4363-3cdf-4778-9f88-d89c5ff83e95', '00:57')
) AS leitura(id, hora)
WHERE pacote.id = leitura.id::uuid;
