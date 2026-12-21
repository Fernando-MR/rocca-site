-- 21/12/2026: novos serviços pedidos pelo Fernando.
-- Os de obra maior (pintura, demolição, ar-condicionado, carregador, cerca, telhado) agendam
-- uma visita de orçamento de 1 hora; o trabalho em si é marcado depois, pelo painel ou pelo WhatsApp.
insert into public.services (site_id, code, name, description, price_label, duration_minutes, sort) values
  ('br', 'solar-limpeza', 'Limpeza de painéis solares', 'Lavagem com água pura e escova macia, sem produto abrasivo, e inspeção visual das placas e fixações. Telhado com acesso seguro.', 'R$ 20 por placa, mínimo R$ 180', 120, 90),
  ('br', 'solar-revisao', 'Revisão de sistema solar', 'Inversor, string box, conectores, cabos, aterramento e leitura da geração, com relatório e fotos pelo WhatsApp.', 'R$ 280 até 20 placas', 120, 100),
  ('br', 'ar-condicionado', 'Instalação de ar-condicionado (visita de orçamento)', 'Split de parede: avalio o local, a tubulação e o ponto elétrico e passo o preço fechado.', 'Visita grátis · instalação a partir de R$ 450 (até 12.000 BTUs)', 60, 110),
  ('br', 'carregador-ve', 'Carregador de carro elétrico (visita de orçamento)', 'Avalio o quadro e o padrão de entrada e planejo o circuito exclusivo com disjuntor e DR.', 'Visita grátis · instalação a partir de R$ 600', 60, 120),
  ('br', 'cerca-eletrica', 'Cerca elétrica (visita de orçamento)', 'Instalação nova, troca de central, fios e isoladores, ou manutenção de cerca que parou.', 'Visita grátis · manutenção a partir de R$ 180', 60, 130),
  ('br', 'pintura', 'Pintura (visita de orçamento)', 'Paredes, tetos, muros e portões. Meço, vejo o estado da superfície e passo o preço.', 'Visita grátis · a partir de R$ 20 por m²', 60, 140),
  ('br', 'demolicao', 'Demolição interna (visita de orçamento)', 'Retirada de revestimentos, bancadas, drywall e paredes sem função estrutural, para preparar a reforma. Caçamba à parte.', 'Visita grátis · diária R$ 450', 60, 150),
  ('br', 'quebra-piso', 'Quebra de pisos e calçadas (visita de orçamento)', 'Remoção de piso, contrapiso e calçada com rompedor. Caçamba à parte.', 'Visita grátis · a partir de R$ 35 por m²', 60, 160),
  ('br', 'jardinagem', 'Jardinagem', 'Corte de grama, poda leve, limpeza de canteiros e recolhimento das folhas.', 'R$ 150 até 2 horas · descarte à parte', 120, 170),
  ('br', 'lavagem-externa', 'Lavagem externa', 'Calçadas, muros, garagens e fachadas térreas com lavadora de alta pressão.', 'R$ 8 por m², mínimo R$ 180', 180, 180),
  ('br', 'lavagem-telhado', 'Lavagem de telhado (visita de orçamento)', 'Telhas cerâmicas ou de concreto, com lavadora e equipamento de segurança para altura.', 'Visita grátis · a partir de R$ 10 por m²', 60, 190);

update public.services set sort = 999 where site_id = 'br' and code = 'diaria';
