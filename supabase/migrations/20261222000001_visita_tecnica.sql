-- Troca a visita de orçamento grátis por visita técnica paga, descontada se o cliente fechar o serviço,
-- com vistoria de segurança incluída. O valor (R$ 90) foi sugerido; confirmar com o Fernando antes de aplicar.
update public.services
set name = replace(name, '(visita de orçamento)', '(visita técnica)'),
    price_label = replace(price_label, 'Visita grátis', 'Visita técnica R$ 90, descontada se fechar'),
    description = description || ' Na visita faço uma vistoria de segurança.'
where site_id = 'br' and price_label like 'Visita grátis%';
