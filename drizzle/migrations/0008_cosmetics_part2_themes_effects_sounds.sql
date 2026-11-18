INSERT INTO public.shop_items (id,categoria,preco,preview,permanente,ativo,ordem,raridade,nivel_minimo,animada,config)
SELECT v.id, v.cat, public.cosmetic_price(v.r), v.prev, true, true, v.ord, v.r, v.lvl, v.anim, '{}'::jsonb
FROM (VALUES
('theme_ocean','tema','ocean','raro',10,NULL::int,false),
('theme_forest','tema','forest','raro',11,NULL,false),
('theme_sakura','tema','sakura','raro',12,NULL,false),
('theme_mint','tema','mint','raro',13,NULL,false),
('theme_amber','tema','amber','raro',14,NULL,false),
('theme_midnight','tema','midnight','epico',15,NULL,false),
('theme_lava','tema','lava','epico',16,NULL,false),
('theme_graphite','tema','graphite','epico',17,NULL,false),
('theme_terminal','tema','terminal','lendario',18,15,false),
('effect_sparks','efeito','sparks','comum',10,NULL,true),
('effect_snow','efeito','snow','comum',11,NULL,true),
('effect_bubbles','efeito','bubbles','comum',12,NULL,true),
('effect_petals','efeito','petals','raro',13,NULL,true),
('effect_coins','efeito','coins','raro',14,NULL,true),
('effect_shockwave','efeito','shockwave','raro',15,NULL,true),
('effect_shooting_stars','efeito','shooting_stars','epico',16,NULL,true),
('effect_lightning','efeito','lightning','epico',17,NULL,true),
('effect_fireworks','efeito','fireworks','lendario',18,10,true),
('sound_soft','som','soft','comum',10,NULL,false),
('sound_wood','som','wood','comum',11,NULL,false),
('sound_crystal','som','crystal','raro',12,NULL,false),
('sound_zen','som','zen','raro',13,NULL,false),
('sound_space','som','space','epico',14,NULL,false)
) AS v(id,cat,prev,r,ord,lvl,anim)
ON CONFLICT (id) DO NOTHING;