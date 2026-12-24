-- Pedido do Fernando em 24/12: sábado das 10h às 16h.
update public.work_hours set start_time = time '10:00', end_time = time '16:00' where site_id = 'br' and dow = 6;
