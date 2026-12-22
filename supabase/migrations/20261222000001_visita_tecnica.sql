-- Troca a visita de orçamento grátis por visita técnica paga, descontada se o cliente fechar o serviço,
-- com vistoria de segurança incluída. Valor R$ 90 escolhido pelo Fernando em 22/12/2026.
update public.services
set name = replace(name, '(visita de orçamento)', '(visita técnica)'),
    price_label = replace(price_label, 'Visita grátis', 'Visita técnica R$ 90, descontada se fechar'),
    description = description || ' Na visita faço uma vistoria de segurança.'
where site_id = 'br' and price_label like 'Visita grátis%';
