-- Dados iniciais. Tudo pode ser mudado depois pelo painel ou pelo Supabase.

insert into public.sites (id, name, timezone, slot_step_minutes, buffer_minutes, min_notice_hours, max_days_ahead, opens_on, accepting)
values
  ('br', 'Rocca Reparos', 'America/Sao_Paulo', 30, 30, 12, 60, date '2027-01-18', true),
  -- Zaragoza fica desligado até a mudança: o painel liga quando for a hora.
  ('es', 'Rocca Energía', 'Europe/Madrid', 60, 30, 12, 45, null, false);

insert into public.site_secrets (site_id) values ('br'), ('es');

-- Brasil: segunda a sexta 8h às 18h, sábado 8h às 13h.
insert into public.work_hours (site_id, dow, start_time, end_time)
select 'br', d, time '08:00', time '18:00' from generate_series(1, 5) d
union all select 'br', 6, time '08:00', time '13:00';

-- Zaragoza: lunes a viernes 8:00 a 19:00 (como na prévia).
insert into public.work_hours (site_id, dow, start_time, end_time)
select 'es', d, time '08:00', time '19:00' from generate_series(1, 5) d;

-- Serviços que o cliente agenda. Preços do Plano Rocca Reparos (mão de obra, material à parte).
insert into public.services (site_id, code, name, description, price_label, duration_minutes, sort) values
  ('br', 'hora', 'Pequenos reparos (por hora)', 'Tomadas, luminárias, prateleiras, cortinas, fechaduras, torneiras e outros reparos rápidos.', 'R$ 90 por hora (mínimo 1 hora)', 60, 10),
  ('br', 'chuveiro', 'Chuveiro elétrico', 'Instalação com ponto e fiação prontos, ou troca de resistência.', 'R$ 150 instalação · R$ 60 resistência', 60, 20),
  ('br', 'ventilador', 'Ventilador de teto', 'Montagem e ligação de ventilador de teto.', 'R$ 160', 120, 30),
  ('br', 'suporte-tv', 'Suporte de TV', 'Fixação de suporte para TV de até 55 polegadas.', 'R$ 150', 60, 40),
  ('br', 'casa-em-dia', 'Pacote Casa em Dia', 'Você faz a lista e eu resolvo o que couber em 3 horas.', 'R$ 240 (3 horas)', 180, 50),
  ('br', 'mudanca', 'Pacote Mudança Pronta', 'Luminárias, cortinas, suporte de TV, prateleiras e chuveiro para quem acabou de mudar.', 'R$ 330 (4 horas)', 240, 60),
  ('br', 'checkup', 'Check-up Elétrico', 'Revisão de tomadas, quadro, disjuntores, chuveiro e aterramento visível, com relatório e fotos pelo WhatsApp.', 'R$ 250 (até 70 m²)', 120, 70),
  ('br', 'diaria', 'Diária', 'Dia inteiro para vários reparos ou vários imóveis.', 'R$ 450', 600, 80),
  ('es', 'averia', 'Reparación de averías', 'Apagones parciales, diferenciales que saltan, enchufes sin corriente o cortocircuitos.', 'Visita y diagnóstico 50 € (se descuenta si aceptas el trabajo)', 60, 10),
  ('es', 'cuadros', 'Cuadros eléctricos e iluminación', 'Renovación y ampliación de cuadros, protecciones e iluminación LED.', 'Visita y diagnóstico 50 € (se descuenta si aceptas el trabajo)', 60, 20),
  ('es', 'solar', 'Paneles solares fotovoltaicos', 'Estudio de autoconsumo para reducir tu factura.', 'Visita y diagnóstico 50 € (se descuenta si aceptas el trabajo)', 60, 30),
  ('es', 'boletin', 'Boletines y eficiencia energética', 'Certificados de instalación para altas y cambios de potencia.', 'Visita y diagnóstico 50 € (se descuenta si aceptas el trabajo)', 60, 40);
