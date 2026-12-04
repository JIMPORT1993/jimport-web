BEGIN;
-- Solo nombre y descripción. Protege ediciones posteriores.
DO $$
DECLARE n integer;
BEGIN
UPDATE public.products SET name='UGREEN Power Bank Nexode PB722 25.000 mAh 200 W', description='Energía portátil para equipos compatibles con carga USB.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
Capacidad nominal: 25.000 mAh (90 Wh). Potencia total: hasta 200 W. Dos USB-C y un USB-A. USB-C1 hasta 140 W; USB-C2 hasta 100 W; recarga hasta 65 W. Pantalla TFT. Sin carga inalámbrica.

Identificación del producto
Marca: UGREEN
Referencia: 35525B
Categoría: POWER BANKS

Compatibilidad y uso
Portátiles, tabletas y teléfonos compatibles con USB Power Delivery. La potencia depende del cable y del reparto entre puertos.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.

Referencia de consulta
https://eu.ugreen.com/es-es/products/ugreen-nexode-power-bank-200w-25000mah' WHERE id='0298ee11-b5f2-4be0-97f7-4983c7512b91'::uuid AND model IS NOT DISTINCT FROM '35525B' AND ( (name IS NOT DISTINCT FROM 'Power Bank Nexode de 25.000 mAh • 200W PB722' AND description IS NOT DISTINCT FROM 'Energía para jornadas exigentes

25.000 mAh y hasta 200 W de potencia total; pantalla digital y energía nominal de 90 Wh.

Identificación del producto
Marca: UGREEN
Referencia: 35525B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Referencia de consulta
https://eu.ugreen.com/es-es/products/ugreen-nexode-power-bank-200w-25000mah') OR  (name IS NOT DISTINCT FROM 'Power Bank Nexode de 25.000 mAh • 200W PB722' AND description IS NOT DISTINCT FROM 'Energía portátil para equipos compatibles con carga USB.

Especificaciones técnicas
Capacidad nominal: 25.000 mAh (90 Wh). Potencia total: hasta 200 W. Dos USB-C y un USB-A. USB-C1 hasta 140 W; USB-C2 hasta 100 W; recarga hasta 65 W. Pantalla TFT. Sin carga inalámbrica.

Compatibilidad y uso
Portátiles, tabletas y teléfonos compatibles con USB Power Delivery. La potencia depende del cable y del reparto entre puertos.

Referencia de consulta
https://eu.ugreen.com/es-es/products/ugreen-nexode-power-bank-200w-25000mah') OR  (name IS NOT DISTINCT FROM 'UGREEN Power Bank Nexode PB722 25.000 mAh 200 W' AND description IS NOT DISTINCT FROM 'Energía portátil para equipos compatibles con carga USB.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
Capacidad nominal: 25.000 mAh (90 Wh). Potencia total: hasta 200 W. Dos USB-C y un USB-A. USB-C1 hasta 140 W; USB-C2 hasta 100 W; recarga hasta 65 W. Pantalla TFT. Sin carga inalámbrica.

Identificación del producto
Marca: UGREEN
Referencia: 35525B
Categoría: POWER BANKS

Compatibilidad y uso
Portátiles, tabletas y teléfonos compatibles con USB Power Delivery. La potencia depende del cable y del reparto entre puertos.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.

Referencia de consulta
https://eu.ugreen.com/es-es/products/ugreen-nexode-power-bank-200w-25000mah'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 0298ee11-b5f2-4be0-97f7-4983c7512b91'; END IF;
UPDATE public.products SET name='UGREEN Cargador Nexode Pro X755 65 W con cable', description='Carga versátil en un solo adaptador.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Hasta 65 W, dos USB-C y un USB-A; incluye cable de 1,5 m.

Identificación del producto
Marca: UGREEN
Referencia: 25870
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='04e97f94-4e9b-4a0e-828c-251b0eb96ce9'::uuid AND model IS NOT DISTINCT FROM '25870' AND ( (name IS NOT DISTINCT FROM 'CARGADOR NEXODE PRO 65W + CABLE X755' AND description IS NOT DISTINCT FROM 'Carga versátil en un solo adaptador

Hasta 65 W, dos USB-C y un USB-A; incluye cable de 1,5 m.

Identificación del producto
Marca: UGREEN
Referencia: 25870
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'CARGADOR NEXODE PRO 65W + CABLE X755' AND description IS NOT DISTINCT FROM 'Carga versátil en un solo adaptador

Hasta 65 W, dos USB-C y un USB-A; incluye cable de 1,5 m.

Identificación del producto
Marca: UGREEN
Referencia: 25870
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador Nexode Pro X755 65 W con cable' AND description IS NOT DISTINCT FROM 'Carga versátil en un solo adaptador.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Hasta 65 W, dos USB-C y un USB-A; incluye cable de 1,5 m.

Identificación del producto
Marca: UGREEN
Referencia: 25870
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 04e97f94-4e9b-4a0e-828c-251b0eb96ce9'; END IF;
UPDATE public.products SET name='UGREEN Cargador UNO X608 30 W café', description='Carga diaria con personalidad.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Cargador UNO X608 de 30 W en color café.

Identificación del producto
Marca: UGREEN
Referencia: 85351
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='0a0f5120-f25e-462f-83b5-340ee0b83aa6'::uuid AND model IS NOT DISTINCT FROM '85351' AND ( (name IS NOT DISTINCT FROM 'CARGADOR RAPIDO UNO X608 85351 30W CAFE UGREEN' AND description IS NOT DISTINCT FROM 'Carga diaria con personalidad

Cargador UNO X608 de 30 W en color café.

Identificación del producto
Marca: UGREEN
Referencia: 85351
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'CARGADOR RAPIDO UNO X608 85351 30W CAFE UGREEN' AND description IS NOT DISTINCT FROM 'Carga diaria con personalidad

Cargador UNO X608 de 30 W en color café.

Identificación del producto
Marca: UGREEN
Referencia: 85351
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador UNO X608 30 W café' AND description IS NOT DISTINCT FROM 'Carga diaria con personalidad.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Cargador UNO X608 de 30 W en color café.

Identificación del producto
Marca: UGREEN
Referencia: 85351
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 0a0f5120-f25e-462f-83b5-340ee0b83aa6'; END IF;
UPDATE public.products SET name='UGREEN Adaptador USB-C a USB 3.0 US270', description='Conecta accesorios USB desde tu teléfono.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Adaptador US270 de USB-C a USB 3.0; requiere compatibilidad OTG del equipo.

Identificación del producto
Marca: UGREEN
Referencia: 50283
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='0b5b48d9-5d59-4da8-b410-c35608e3edb7'::uuid AND model IS NOT DISTINCT FROM '50283' AND ( (name IS NOT DISTINCT FROM 'ADAPTADOR DE TIPO C A USB 3.0 US270 50283 UGREEN' AND description IS NOT DISTINCT FROM 'Conecta accesorios USB desde tu teléfono

Adaptador US270 de USB-C a USB 3.0; requiere compatibilidad OTG del equipo.

Identificación del producto
Marca: UGREEN
Referencia: 50283
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'ADAPTADOR DE TIPO C A USB 3.0 US270 50283 UGREEN' AND description IS NOT DISTINCT FROM 'Conecta accesorios USB desde tu teléfono

Adaptador US270 de USB-C a USB 3.0; requiere compatibilidad OTG del equipo.

Identificación del producto
Marca: UGREEN
Referencia: 50283
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'UGREEN Adaptador USB-C a USB 3.0 US270' AND description IS NOT DISTINCT FROM 'Conecta accesorios USB desde tu teléfono.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Adaptador US270 de USB-C a USB 3.0; requiere compatibilidad OTG del equipo.

Identificación del producto
Marca: UGREEN
Referencia: 50283
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 0b5b48d9-5d59-4da8-b410-c35608e3edb7'; END IF;
UPDATE public.products SET name='UGREEN Power Bank Nexode PB551 20.000 mAh 145 W', description='Energía portátil de alta potencia.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
20.000 mAh y potencia anunciada de 145 W.

Identificación del producto
Marca: UGREEN
Referencia: 55992B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='123b6847-7ec2-414e-89d4-617bf4b73260'::uuid AND model IS NOT DISTINCT FROM '55992B' AND ( (name IS NOT DISTINCT FROM 'POWER BANK NEXODE PB551 CARGA RAPIDA 145W 20000mAh UGREEN' AND description IS NOT DISTINCT FROM 'Energía portátil de alta potencia

20.000 mAh y potencia anunciada de 145 W.

Identificación del producto
Marca: UGREEN
Referencia: 55992B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'POWER BANK NEXODE PB551 CARGA RAPIDA 145W 20000mAh UGREEN' AND description IS NOT DISTINCT FROM 'Energía portátil de alta potencia

20.000 mAh y potencia anunciada de 145 W.

Identificación del producto
Marca: UGREEN
Referencia: 55992B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'UGREEN Power Bank Nexode PB551 20.000 mAh 145 W' AND description IS NOT DISTINCT FROM 'Energía portátil de alta potencia.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
20.000 mAh y potencia anunciada de 145 W.

Identificación del producto
Marca: UGREEN
Referencia: 55992B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 123b6847-7ec2-414e-89d4-617bf4b73260'; END IF;
UPDATE public.products SET name='UGREEN Power Bank magnética UNO PB572 10.000 mAh 20 W negra', description='Energía magnética en movimiento.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
Batería UNO negra de 10.000 mAh y potencia anunciada de 20 W.

Identificación del producto
Marca: UGREEN
Referencia: 45327
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='13062d25-85fc-4d9a-b0bb-f424701e2a15'::uuid AND model IS NOT DISTINCT FROM '45327' AND ( (name IS NOT DISTINCT FROM 'POWER BANK MAGNETICA UNO PB572 20W 10000mAh NEGRO UGREEN' AND description IS NOT DISTINCT FROM 'Energía magnética en movimiento

Batería UNO negra de 10.000 mAh y potencia anunciada de 20 W.

Identificación del producto
Marca: UGREEN
Referencia: 45327
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'POWER BANK MAGNETICA UNO PB572 20W 10000mAh NEGRO UGREEN' AND description IS NOT DISTINCT FROM 'Energía magnética en movimiento

Batería UNO negra de 10.000 mAh y potencia anunciada de 20 W.

Identificación del producto
Marca: UGREEN
Referencia: 45327
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'UGREEN Power Bank magnética UNO PB572 10.000 mAh 20 W negra' AND description IS NOT DISTINCT FROM 'Energía magnética en movimiento.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
Batería UNO negra de 10.000 mAh y potencia anunciada de 20 W.

Identificación del producto
Marca: UGREEN
Referencia: 45327
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 13062d25-85fc-4d9a-b0bb-f424701e2a15'; END IF;
UPDATE public.products SET name='UGREEN Carcasa SSD M.2 NVMe CM578 10 Gbps', description='Convierte un SSD NVMe compatible en almacenamiento portátil sin herramientas.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
USB 3.2 Gen 2 hasta 10 Gbps, UASP, aluminio, color negro. Formatos M.2 2230, 2242, 2260 y 2280; llaves M y B+M para NVMe.

Identificación del producto
Marca: UGREEN
Referencia: 15512
Categoría: VARIOS

Compatibilidad y uso
Windows, macOS y Linux. Comprueba el protocolo del SSD y la velocidad del puerto anfitrión. La capacidad máxima no se anuncia porque la ficha oficial presenta cifras contradictorias.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='1364bcaa-8be3-4bc3-8337-a8cada97edd0'::uuid AND model IS NOT DISTINCT FROM '15512' AND ( (name IS NOT DISTINCT FROM 'ENCLOUSER PARA DISCO DURO M.2 NVMe SSD CM578 15512 UGREEN' AND description IS NOT DISTINCT FROM 'Convierte tu SSD en almacenamiento externo

Carcasa para unidades M.2 NVMe SSD; verifica formato y dimensiones antes de comprar.

Identificación del producto
Marca: UGREEN
Referencia: 15512
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'UGREEN CM578 – Carcasa SSD M.2 NVMe USB-C 10 Gbps' AND description IS NOT DISTINCT FROM 'Convierte un SSD NVMe compatible en almacenamiento portátil sin herramientas.

Especificaciones técnicas
USB 3.2 Gen 2 hasta 10 Gbps, UASP, aluminio, color negro. Formatos M.2 2230, 2242, 2260 y 2280; llaves M y B+M para NVMe.

Compatibilidad y uso
Windows, macOS y Linux. Comprueba el protocolo del SSD y la velocidad del puerto anfitrión. La capacidad máxima no se anuncia porque la ficha oficial presenta cifras contradictorias.

Contenido del paquete
Carcasa y cables USB-C a USB-C y USB-C a USB-A según fabricante.') OR  (name IS NOT DISTINCT FROM 'UGREEN Carcasa SSD M.2 NVMe CM578 10 Gbps' AND description IS NOT DISTINCT FROM 'Convierte un SSD NVMe compatible en almacenamiento portátil sin herramientas.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
USB 3.2 Gen 2 hasta 10 Gbps, UASP, aluminio, color negro. Formatos M.2 2230, 2242, 2260 y 2280; llaves M y B+M para NVMe.

Identificación del producto
Marca: UGREEN
Referencia: 15512
Categoría: VARIOS

Compatibilidad y uso
Windows, macOS y Linux. Comprueba el protocolo del SSD y la velocidad del puerto anfitrión. La capacidad máxima no se anuncia porque la ficha oficial presenta cifras contradictorias.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 1364bcaa-8be3-4bc3-8337-a8cada97edd0'; END IF;
UPDATE public.products SET name='UGREEN Capturadora HDMI a USB CM489', description='Captura contenido desde HDMI.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
Captura hasta 1080p a 30 Hz y conexión USB Plug and Play.

Identificación del producto
Marca: UGREEN
Referencia: 40189
Categoría: VARIOS

Compatibilidad y uso
Comprueba las interfaces y dimensiones requeridas antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='1444e0b6-8858-4155-a7d0-83988fb9e697'::uuid AND model IS NOT DISTINCT FROM '40189' AND ( (name IS NOT DISTINCT FROM 'Capturadora de video UGREEN HDMI a USB CM489' AND description IS NOT DISTINCT FROM 'Captura contenido desde HDMI

Captura hasta 1080p a 30 Hz y conexión USB Plug and Play.

Identificación del producto
Marca: UGREEN
Referencia: 40189
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'Capturadora de video UGREEN HDMI a USB CM489' AND description IS NOT DISTINCT FROM 'Captura contenido desde HDMI

Captura hasta 1080p a 30 Hz y conexión USB Plug and Play.

Identificación del producto
Marca: UGREEN
Referencia: 40189
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'UGREEN Capturadora HDMI a USB CM489' AND description IS NOT DISTINCT FROM 'Captura contenido desde HDMI.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
Captura hasta 1080p a 30 Hz y conexión USB Plug and Play.

Identificación del producto
Marca: UGREEN
Referencia: 40189
Categoría: VARIOS

Compatibilidad y uso
Comprueba las interfaces y dimensiones requeridas antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 1444e0b6-8858-4155-a7d0-83988fb9e697'; END IF;
UPDATE public.products SET name='UGREEN Cargador Nexode 100 W', description='Potencia para tu escritorio.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Hasta 100 W en un puerto USB-C con cable de 5 A adecuado.

Identificación del producto
Marca: UGREEN
Referencia: 40737
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='148e0567-332b-475c-b613-bc4b7cc65ea3'::uuid AND model IS NOT DISTINCT FROM '40737' AND ( (name IS NOT DISTINCT FROM 'CARGADOR NEXODE 100W' AND description IS NOT DISTINCT FROM 'Potencia para tu escritorio

Hasta 100 W en un puerto USB-C con cable de 5 A adecuado.

Identificación del producto
Marca: UGREEN
Referencia: 40737
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'CARGADOR NEXODE 100W' AND description IS NOT DISTINCT FROM 'Potencia para tu escritorio

Hasta 100 W en un puerto USB-C con cable de 5 A adecuado.

Identificación del producto
Marca: UGREEN
Referencia: 40737
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador Nexode 100 W' AND description IS NOT DISTINCT FROM 'Potencia para tu escritorio.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Hasta 100 W en un puerto USB-C con cable de 5 A adecuado.

Identificación del producto
Marca: UGREEN
Referencia: 40737
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 148e0567-332b-475c-b613-bc4b7cc65ea3'; END IF;
UPDATE public.products SET name='UGREEN DAC de audio CM721', description='Audio y carga en una conexión.

Integra el audio en tu rutina de entretenimiento o trabajo.

Especificaciones técnicas
Audio de 24 bits/96 kHz, carga PD simultánea y funcionamiento Plug and Play.

Identificación del producto
Marca: UGREEN
Referencia: cm721
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='1609292c-421c-44a1-b81c-6ed8a329846f'::uuid AND model IS NOT DISTINCT FROM 'cm721' AND ( (name IS NOT DISTINCT FROM 'DACK para Audio de alta resolución' AND description IS NOT DISTINCT FROM 'Audio y carga en una conexión

Audio de 24 bits/96 kHz, carga PD simultánea y funcionamiento Plug and Play.

Identificación del producto
Marca: UGREEN
Referencia: cm721
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.') OR  (name IS NOT DISTINCT FROM 'DACK para Audio de alta resolución' AND description IS NOT DISTINCT FROM 'Audio y carga en una conexión

Audio de 24 bits/96 kHz, carga PD simultánea y funcionamiento Plug and Play.

Identificación del producto
Marca: UGREEN
Referencia: cm721
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.') OR  (name IS NOT DISTINCT FROM 'UGREEN DAC de audio CM721' AND description IS NOT DISTINCT FROM 'Audio y carga en una conexión.

Integra el audio en tu rutina de entretenimiento o trabajo.

Especificaciones técnicas
Audio de 24 bits/96 kHz, carga PD simultánea y funcionamiento Plug and Play.

Identificación del producto
Marca: UGREEN
Referencia: cm721
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 1609292c-421c-44a1-b81c-6ed8a329846f'; END IF;
UPDATE public.products SET name='UGREEN Cable UNO USB-C a USB-C 100 W 1 m', description='Carga con información a la vista.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable UNO USB-C a USB-C de 100 W, 5 A y 1 m con pantalla LED.

Identificación del producto
Marca: UGREEN
Referencia: 35501
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='170011d7-41fa-4b86-a489-5e5d9a1c8991'::uuid AND model IS NOT DISTINCT FROM '35501' AND ( (name IS NOT DISTINCT FROM 'Cable Uno USB-C a USB-C 100W ROBOT 5A 1M' AND description IS NOT DISTINCT FROM 'Carga con información a la vista

Cable UNO USB-C a USB-C de 100 W, 5 A y 1 m con pantalla LED.

Identificación del producto
Marca: UGREEN
Referencia: 35501
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'Cable Uno USB-C a USB-C 100W ROBOT 5A 1M' AND description IS NOT DISTINCT FROM 'Carga con información a la vista

Cable UNO USB-C a USB-C de 100 W, 5 A y 1 m con pantalla LED.

Identificación del producto
Marca: UGREEN
Referencia: 35501
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable UNO USB-C a USB-C 100 W 1 m' AND description IS NOT DISTINCT FROM 'Carga con información a la vista.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable UNO USB-C a USB-C de 100 W, 5 A y 1 m con pantalla LED.

Identificación del producto
Marca: UGREEN
Referencia: 35501
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 170011d7-41fa-4b86-a489-5e5d9a1c8991'; END IF;
UPDATE public.products SET name='UGREEN Cargador UNO CD361 65 W púrpura', description='Potencia con diseño expresivo.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Cargador UNO púrpura de 65 W con tecnología GaN y protecciones integradas.

Identificación del producto
Marca: UGREEN
Referencia: 35314
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='18967a43-2627-4776-89a3-9fbe639870c9'::uuid AND model IS NOT DISTINCT FROM '35314' AND ( (name IS NOT DISTINCT FROM 'Cargador rápido CD361 UNO GR 65W PURPURA' AND description IS NOT DISTINCT FROM 'Potencia con diseño expresivo

Cargador UNO púrpura de 65 W con tecnología GaN y protecciones integradas.

Identificación del producto
Marca: UGREEN
Referencia: 35314
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Cargador rápido CD361 UNO GR 65W PURPURA' AND description IS NOT DISTINCT FROM 'Potencia con diseño expresivo

Cargador UNO púrpura de 65 W con tecnología GaN y protecciones integradas.

Identificación del producto
Marca: UGREEN
Referencia: 35314
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador UNO CD361 65 W púrpura' AND description IS NOT DISTINCT FROM 'Potencia con diseño expresivo.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Cargador UNO púrpura de 65 W con tecnología GaN y protecciones integradas.

Identificación del producto
Marca: UGREEN
Referencia: 35314
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 18967a43-2627-4776-89a3-9fbe639870c9'; END IF;
UPDATE public.products SET name='UGREEN Cargador UNO CD361 65 W negro', description='Carga inteligente con estilo UNO.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
65 W, tecnología GaN, dos USB-C, un USB-A y pantalla LED con expresiones.

Identificación del producto
Marca: UGREEN
Referencia: 15570
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='1d8d7320-dcbe-4a43-a5ab-e71b2a780181'::uuid AND model IS NOT DISTINCT FROM '15570' AND ( (name IS NOT DISTINCT FROM 'Cargador Uno de 65W Negro CD361' AND description IS NOT DISTINCT FROM 'Carga inteligente con estilo UNO

65 W, tecnología GaN, dos USB-C, un USB-A y pantalla LED con expresiones.

Identificación del producto
Marca: UGREEN
Referencia: 15570
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Cargador Uno de 65W Negro CD361' AND description IS NOT DISTINCT FROM 'Carga inteligente con estilo UNO

65 W, tecnología GaN, dos USB-C, un USB-A y pantalla LED con expresiones.

Identificación del producto
Marca: UGREEN
Referencia: 15570
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador UNO CD361 65 W negro' AND description IS NOT DISTINCT FROM 'Carga inteligente con estilo UNO.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
65 W, tecnología GaN, dos USB-C, un USB-A y pantalla LED con expresiones.

Identificación del producto
Marca: UGREEN
Referencia: 15570
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 1d8d7320-dcbe-4a43-a5ab-e71b2a780181'; END IF;
UPDATE public.products SET name='UGREEN Trípode para cámara y teléfono LP661', description='Encuadres más estables.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Trípode LP661 para cámara y teléfono; comprueba el tipo de montaje de tu equipo.

Identificación del producto
Marca: UGREEN
Referencia: 15187
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='1dc3c496-f336-4dce-b491-0d3da54e297f'::uuid AND model IS NOT DISTINCT FROM '15187' AND ( (name IS NOT DISTINCT FROM 'TRIPODE PROFESIONAL PARA CAMARA Y TELEFONO LP661 15187 UGREEN' AND description IS NOT DISTINCT FROM 'Encuadres más estables

Trípode LP661 para cámara y teléfono; comprueba el tipo de montaje de tu equipo.

Identificación del producto
Marca: UGREEN
Referencia: 15187
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'TRIPODE PROFESIONAL PARA CAMARA Y TELEFONO LP661 15187 UGREEN' AND description IS NOT DISTINCT FROM 'Encuadres más estables

Trípode LP661 para cámara y teléfono; comprueba el tipo de montaje de tu equipo.

Identificación del producto
Marca: UGREEN
Referencia: 15187
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'UGREEN Trípode para cámara y teléfono LP661' AND description IS NOT DISTINCT FROM 'Encuadres más estables.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Trípode LP661 para cámara y teléfono; comprueba el tipo de montaje de tu equipo.

Identificación del producto
Marca: UGREEN
Referencia: 15187
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 1dc3c496-f336-4dce-b491-0d3da54e297f'; END IF;
UPDATE public.products SET name='UGREEN Cable USB-C a HDMI MM142', description='Lleva tu pantalla a un monitor.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
USB-C a HDMI con resolución hasta 4K a 60 Hz; requiere salida de vídeo compatible.

Identificación del producto
Marca: UGREEN
Referencia: 50570
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='2668c986-34dc-4df4-9189-ffa335d9187c'::uuid AND model IS NOT DISTINCT FROM '50570' AND ( (name IS NOT DISTINCT FROM 'Cable tipo C - HDMI MM142' AND description IS NOT DISTINCT FROM 'Lleva tu pantalla a un monitor

USB-C a HDMI con resolución hasta 4K a 60 Hz; requiere salida de vídeo compatible.

Identificación del producto
Marca: UGREEN
Referencia: 50570
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'Cable tipo C - HDMI MM142' AND description IS NOT DISTINCT FROM 'Lleva tu pantalla a un monitor

USB-C a HDMI con resolución hasta 4K a 60 Hz; requiere salida de vídeo compatible.

Identificación del producto
Marca: UGREEN
Referencia: 50570
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable USB-C a HDMI MM142' AND description IS NOT DISTINCT FROM 'Lleva tu pantalla a un monitor.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
USB-C a HDMI con resolución hasta 4K a 60 Hz; requiere salida de vídeo compatible.

Identificación del producto
Marca: UGREEN
Referencia: 50570
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 2668c986-34dc-4df4-9189-ffa335d9187c'; END IF;
UPDATE public.products SET name='ANKER Nano 45 W borgoña', description='Carga compacta en tono borgoña.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
El catálogo indica 45 W y color borgoña; la referencia exacta requiere confirmación.

Identificación del producto
Marca: ANKER
Referencia: A131DJ92
Categoría: CARGADORES

Compatibilidad y uso
Comprueba el conector, protocolo y potencia admitidos por tu dispositivo. La potencia puede repartirse entre puertos.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='27dad24e-f0f5-489d-b59d-cb8dbba163e9'::uuid AND model IS NOT DISTINCT FROM 'A131DJ92' AND ( (name IS NOT DISTINCT FROM 'Anker Nano de 45W en color Borgoña' AND description IS NOT DISTINCT FROM 'Carga compacta en tono borgoña

Anker Nano USB-C de hasta 45 W, entrada de 100 a 240 V.

Identificación del producto
Marca: ANKER
Referencia: A131DJ92
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Anker Nano de 45W en color Borgoña' AND description IS NOT DISTINCT FROM 'Carga compacta en tono borgoña

Anker Nano USB-C de hasta 45 W, entrada de 100 a 240 V.

Identificación del producto
Marca: ANKER
Referencia: A131DJ92
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'ANKER Nano 45 W borgoña' AND description IS NOT DISTINCT FROM 'Carga compacta en tono borgoña.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
El catálogo indica 45 W y color borgoña; la referencia exacta requiere confirmación.

Identificación del producto
Marca: ANKER
Referencia: A131DJ92
Categoría: CARGADORES

Compatibilidad y uso
Comprueba el conector, protocolo y potencia admitidos por tu dispositivo. La potencia puede repartirse entre puertos.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 27dad24e-f0f5-489d-b59d-cb8dbba163e9'; END IF;
UPDATE public.products SET name='UGREEN Cable USB-C a USB-C L530 240 W 2 m', description='Un cable para equipos de alta potencia.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
USB-C a USB-C de 2 m, hasta 240 W PD 3.1, 5 A y datos hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: L530
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='2f98d506-ceac-477d-933a-4add7d759e1b'::uuid AND model IS NOT DISTINCT FROM 'L530' AND ( (name IS NOT DISTINCT FROM 'Cable USB-C a USB-C  240W 2M' AND description IS NOT DISTINCT FROM 'Un cable para equipos de alta potencia

USB-C a USB-C de 2 m, hasta 240 W PD 3.1, 5 A y datos hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: L530
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'Cable USB-C a USB-C  240W 2M' AND description IS NOT DISTINCT FROM 'Un cable para equipos de alta potencia

USB-C a USB-C de 2 m, hasta 240 W PD 3.1, 5 A y datos hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: L530
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable USB-C a USB-C L530 240 W 2 m' AND description IS NOT DISTINCT FROM 'Un cable para equipos de alta potencia.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
USB-C a USB-C de 2 m, hasta 240 W PD 3.1, 5 A y datos hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: L530
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 2f98d506-ceac-477d-933a-4add7d759e1b'; END IF;
UPDATE public.products SET name='UGREEN Audífonos HiTune S3 WS209', description='Escucha sin aislarte del entorno.

Integra el audio en tu rutina de entretenimiento o trabajo.

Especificaciones técnicas
Diseño abierto tipo clip, Bluetooth 5.4, drivers de 12 mm, hasta 30 h e IPX5.

Identificación del producto
Marca: UGREEN
Referencia: WS209
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='3199259e-d1a3-4421-902d-ab020d99e5ff'::uuid AND model IS NOT DISTINCT FROM 'WS209' AND ( (name IS NOT DISTINCT FROM 'Audífonos HiTune S3' AND description IS NOT DISTINCT FROM 'Escucha sin aislarte del entorno

Diseño abierto tipo clip, Bluetooth 5.4, drivers de 12 mm, hasta 30 h e IPX5.

Identificación del producto
Marca: UGREEN
Referencia: WS209
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.') OR  (name IS NOT DISTINCT FROM 'Audífonos HiTune S3' AND description IS NOT DISTINCT FROM 'Escucha sin aislarte del entorno

Diseño abierto tipo clip, Bluetooth 5.4, drivers de 12 mm, hasta 30 h e IPX5.

Identificación del producto
Marca: UGREEN
Referencia: WS209
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.') OR  (name IS NOT DISTINCT FROM 'UGREEN Audífonos HiTune S3 WS209' AND description IS NOT DISTINCT FROM 'Escucha sin aislarte del entorno.

Integra el audio en tu rutina de entretenimiento o trabajo.

Especificaciones técnicas
Diseño abierto tipo clip, Bluetooth 5.4, drivers de 12 mm, hasta 30 h e IPX5.

Identificación del producto
Marca: UGREEN
Referencia: WS209
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 3199259e-d1a3-4421-902d-ab020d99e5ff'; END IF;
UPDATE public.products SET name='ANKER Cable USB-C a USB-C 240 W 1 m', description='Carga de alta potencia con acabado trenzado.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable Anker USB-C a USB-C de 1 m y hasta 240 W.

Identificación del producto
Marca: ANKER
Referencia: A8060H22
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='323c5b43-ec43-446b-95f9-c473d2a68286'::uuid AND model IS NOT DISTINCT FROM 'A8060H22' AND ( (name IS NOT DISTINCT FROM 'Cable Anker Usb-c To Usb-c De 240w 1M' AND description IS NOT DISTINCT FROM 'Carga de alta potencia con acabado trenzado

Cable Anker USB-C a USB-C de 1 m y hasta 240 W.

Identificación del producto
Marca: ANKER
Referencia: A8060H22
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'Cable Anker Usb-c To Usb-c De 240w 1M' AND description IS NOT DISTINCT FROM 'Carga de alta potencia con acabado trenzado

Cable Anker USB-C a USB-C de 1 m y hasta 240 W.

Identificación del producto
Marca: ANKER
Referencia: A8060H22
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'ANKER Cable USB-C a USB-C 240 W 1 m' AND description IS NOT DISTINCT FROM 'Carga de alta potencia con acabado trenzado.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable Anker USB-C a USB-C de 1 m y hasta 240 W.

Identificación del producto
Marca: ANKER
Referencia: A8060H22
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 323c5b43-ec43-446b-95f9-c473d2a68286'; END IF;
UPDATE public.products SET name='UGREEN Cargador vehicular 30 W', description='Carga durante tus recorridos.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Adaptador vehicular de 30 W con USB-A y USB-C; admite Quick Charge según la ficha.

Identificación del producto
Marca: UGREEN
Referencia: 40858
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='35452a96-f496-4724-9e43-4172c01d9fcf'::uuid AND model IS NOT DISTINCT FROM '40858' AND ( (name IS NOT DISTINCT FROM 'CARGADOR DE VEHICULO UGREEN 30W' AND description IS NOT DISTINCT FROM 'Carga durante tus recorridos

Adaptador vehicular de 30 W con USB-A y USB-C; admite Quick Charge según la ficha.

Identificación del producto
Marca: UGREEN
Referencia: 40858
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'CARGADOR DE VEHICULO UGREEN 30W' AND description IS NOT DISTINCT FROM 'Carga durante tus recorridos

Adaptador vehicular de 30 W con USB-A y USB-C; admite Quick Charge según la ficha.

Identificación del producto
Marca: UGREEN
Referencia: 40858
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador vehicular 30 W' AND description IS NOT DISTINCT FROM 'Carga durante tus recorridos.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Adaptador vehicular de 30 W con USB-A y USB-C; admite Quick Charge según la ficha.

Identificación del producto
Marca: UGREEN
Referencia: 40858
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 35452a96-f496-4724-9e43-4172c01d9fcf'; END IF;
UPDATE public.products SET name='UGREEN Cargador X512 20 W', description='Carga práctica para el día a día.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
20 W, puerto USB-C, tecnología GaN y enchufe americano fijo.

Identificación del producto
Marca: UGREEN
Referencia: X512
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='3738a3b3-962a-466a-acfb-a0dadd98888a'::uuid AND model IS NOT DISTINCT FROM 'X512' AND ( (name IS NOT DISTINCT FROM 'Cargador de 20W' AND description IS NOT DISTINCT FROM 'Carga práctica para el día a día

20 W, puerto USB-C, tecnología GaN y enchufe americano fijo.

Identificación del producto
Marca: UGREEN
Referencia: X512
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Cargador de 20W' AND description IS NOT DISTINCT FROM 'Carga práctica para el día a día

20 W, puerto USB-C, tecnología GaN y enchufe americano fijo.

Identificación del producto
Marca: UGREEN
Referencia: X512
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador X512 20 W' AND description IS NOT DISTINCT FROM 'Carga práctica para el día a día.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
20 W, puerto USB-C, tecnología GaN y enchufe americano fijo.

Identificación del producto
Marca: UGREEN
Referencia: X512
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 3738a3b3-962a-466a-acfb-a0dadd98888a'; END IF;
UPDATE public.products SET name='UGREEN Cargador UNO CD359 30 W lila', description='Un robot que acompaña tu carga.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
UNO lila de 30 W con USB-C, tecnología GaN y pantalla LED.

Identificación del producto
Marca: UGREEN
Referencia: 25036
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='3934beba-4ddd-4fee-bd51-363a114cdd23'::uuid AND model IS NOT DISTINCT FROM '25036' AND ( (name IS NOT DISTINCT FROM 'Cargador Rápido UNO RG CD359 25036 30W LILA' AND description IS NOT DISTINCT FROM 'Un robot que acompaña tu carga

UNO lila de 30 W con USB-C, tecnología GaN y pantalla LED.

Identificación del producto
Marca: UGREEN
Referencia: 25036
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Cargador Rápido UNO RG CD359 25036 30W LILA' AND description IS NOT DISTINCT FROM 'Un robot que acompaña tu carga

UNO lila de 30 W con USB-C, tecnología GaN y pantalla LED.

Identificación del producto
Marca: UGREEN
Referencia: 25036
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador UNO CD359 30 W lila' AND description IS NOT DISTINCT FROM 'Un robot que acompaña tu carga.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
UNO lila de 30 W con USB-C, tecnología GaN y pantalla LED.

Identificación del producto
Marca: UGREEN
Referencia: 25036
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 3934beba-4ddd-4fee-bd51-363a114cdd23'; END IF;
UPDATE public.products SET name='UGREEN Carcasa USB-C para disco 50743', description='Almacenamiento externo a tu alcance.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
Carcasa USB-C para disco; confirma interfaz y velocidad exactas antes de elegirla.

Identificación del producto
Marca: UGREEN
Referencia: 50743
Categoría: VARIOS

Compatibilidad y uso
Comprueba las interfaces y dimensiones requeridas antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='3b542586-96e2-49b3-9ac9-efcbfe0ce0b0'::uuid AND model IS NOT DISTINCT FROM '50743' AND ( (name IS NOT DISTINCT FROM 'Ugreen Usb - C Enclouser Disco 6gb' AND description IS NOT DISTINCT FROM 'Almacenamiento externo a tu alcance

Carcasa USB-C para disco; confirma interfaz y velocidad exactas antes de elegirla.

Identificación del producto
Marca: UGREEN
Referencia: 50743
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'Ugreen Usb - C Enclouser Disco 6gb' AND description IS NOT DISTINCT FROM 'Almacenamiento externo a tu alcance

Carcasa USB-C para disco; confirma interfaz y velocidad exactas antes de elegirla.

Identificación del producto
Marca: UGREEN
Referencia: 50743
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'UGREEN Carcasa USB-C para disco 50743' AND description IS NOT DISTINCT FROM 'Almacenamiento externo a tu alcance.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
Carcasa USB-C para disco; confirma interfaz y velocidad exactas antes de elegirla.

Identificación del producto
Marca: UGREEN
Referencia: 50743
Categoría: VARIOS

Compatibilidad y uso
Comprueba las interfaces y dimensiones requeridas antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 3b542586-96e2-49b3-9ac9-efcbfe0ce0b0'; END IF;
UPDATE public.products SET name='UGREEN Hub CM888 6 en 1', description='Amplía las conexiones de tu equipo.

Centraliza conexiones y reduce la necesidad de intercambiar accesorios constantemente.

Especificaciones técnicas
Hub de seis puertos con HDMI 4K a 60 Hz y entrada PD de hasta 100 W según el registro.

Identificación del producto
Marca: UGREEN
Referencia: CM888
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='3f6a717d-546f-4e62-9285-113ad41cc2dc'::uuid AND model IS NOT DISTINCT FROM 'CM888' AND ( (name IS NOT DISTINCT FROM 'HUB 6 EN 1' AND description IS NOT DISTINCT FROM 'Amplía las conexiones de tu equipo

Hub de seis puertos con HDMI 4K a 60 Hz y entrada PD de hasta 100 W según el registro.

Identificación del producto
Marca: UGREEN
Referencia: CM888
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.') OR  (name IS NOT DISTINCT FROM 'HUB 6 EN 1' AND description IS NOT DISTINCT FROM 'Amplía las conexiones de tu equipo

Hub de seis puertos con HDMI 4K a 60 Hz y entrada PD de hasta 100 W según el registro.

Identificación del producto
Marca: UGREEN
Referencia: CM888
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Hub CM888 6 en 1' AND description IS NOT DISTINCT FROM 'Amplía las conexiones de tu equipo.

Centraliza conexiones y reduce la necesidad de intercambiar accesorios constantemente.

Especificaciones técnicas
Hub de seis puertos con HDMI 4K a 60 Hz y entrada PD de hasta 100 W según el registro.

Identificación del producto
Marca: UGREEN
Referencia: CM888
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 3f6a717d-546f-4e62-9285-113ad41cc2dc'; END IF;
UPDATE public.products SET name='UGREEN Cable UNO USB-C a USB-C 100 W 2 m', description='Mayor libertad de movimiento.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable UNO negro USB-C a USB-C de 2 m, 100 W, 5 A y chip E-Marker.

Identificación del producto
Marca: UGREEN
Referencia: L509
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='3f8f8c13-9424-4ccd-84b2-58b4f3672562'::uuid AND model IS NOT DISTINCT FROM 'L509' AND ( (name IS NOT DISTINCT FROM 'Cable Uno USB-C a USB-C 100W 5A 2M' AND description IS NOT DISTINCT FROM 'Mayor libertad de movimiento

Cable UNO negro USB-C a USB-C de 2 m, 100 W, 5 A y chip E-Marker.

Identificación del producto
Marca: UGREEN
Referencia: L509
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'Cable Uno USB-C a USB-C 100W 5A 2M' AND description IS NOT DISTINCT FROM 'Mayor libertad de movimiento

Cable UNO negro USB-C a USB-C de 2 m, 100 W, 5 A y chip E-Marker.

Identificación del producto
Marca: UGREEN
Referencia: L509
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable UNO USB-C a USB-C 100 W 2 m' AND description IS NOT DISTINCT FROM 'Mayor libertad de movimiento.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable UNO negro USB-C a USB-C de 2 m, 100 W, 5 A y chip E-Marker.

Identificación del producto
Marca: UGREEN
Referencia: L509
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 3f8f8c13-9424-4ccd-84b2-58b4f3672562'; END IF;
UPDATE public.products SET name='UGREEN Adaptador USB-A Bluetooth 5.3 CM591', description='Conectividad inalámbrica para tu computadora.

Complementa tu estación de trabajo con una solución dedicada.

Especificaciones técnicas
Adaptador USB-A con Bluetooth 5.3; comprueba compatibilidad del sistema operativo.

Identificación del producto
Marca: UGREEN
Referencia: CM591
Categoría: PERIFÉRICOS

Compatibilidad y uso
Comprueba el sistema operativo, la conexión y las funciones admitidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='418eccf0-0799-457e-bd81-58f57b6de7e4'::uuid AND model IS NOT DISTINCT FROM 'CM591' AND ( (name IS NOT DISTINCT FROM 'Adaptador Bluetooth 5.3 USB-A' AND description IS NOT DISTINCT FROM 'Conectividad inalámbrica para tu computadora

Adaptador USB-A con Bluetooth 5.3; comprueba compatibilidad del sistema operativo.

Identificación del producto
Marca: UGREEN
Referencia: CM591
Categoría: PERIFÉRICOS') OR  (name IS NOT DISTINCT FROM 'Adaptador Bluetooth 5.3 USB-A' AND description IS NOT DISTINCT FROM 'Conectividad inalámbrica para tu computadora

Adaptador USB-A con Bluetooth 5.3; comprueba compatibilidad del sistema operativo.

Identificación del producto
Marca: UGREEN
Referencia: CM591
Categoría: PERIFÉRICOS') OR  (name IS NOT DISTINCT FROM 'UGREEN Adaptador USB-A Bluetooth 5.3 CM591' AND description IS NOT DISTINCT FROM 'Conectividad inalámbrica para tu computadora.

Complementa tu estación de trabajo con una solución dedicada.

Especificaciones técnicas
Adaptador USB-A con Bluetooth 5.3; comprueba compatibilidad del sistema operativo.

Identificación del producto
Marca: UGREEN
Referencia: CM591
Categoría: PERIFÉRICOS

Compatibilidad y uso
Comprueba el sistema operativo, la conexión y las funciones admitidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 418eccf0-0799-457e-bd81-58f57b6de7e4'; END IF;
UPDATE public.products SET name='UGREEN Trípode para selfies LP680 con control Bluetooth', description='Captura tus momentos a distancia.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Trípode para selfies LP680 con control Bluetooth.

Identificación del producto
Marca: UGREEN
Referencia: 15609
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='46230ff1-f6db-4c89-8e0c-8a3960fb1ea5'::uuid AND model IS NOT DISTINCT FROM '15609' AND ( (name IS NOT DISTINCT FROM 'TRIPODE PARA SELFIES CON CONTROL BLUETOOTH LP680 15609 UGREEN' AND description IS NOT DISTINCT FROM 'Captura tus momentos a distancia

Trípode para selfies LP680 con control Bluetooth.

Identificación del producto
Marca: UGREEN
Referencia: 15609
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'TRIPODE PARA SELFIES CON CONTROL BLUETOOTH LP680 15609 UGREEN' AND description IS NOT DISTINCT FROM 'Captura tus momentos a distancia

Trípode para selfies LP680 con control Bluetooth.

Identificación del producto
Marca: UGREEN
Referencia: 15609
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'UGREEN Trípode para selfies LP680 con control Bluetooth' AND description IS NOT DISTINCT FROM 'Captura tus momentos a distancia.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Trípode para selfies LP680 con control Bluetooth.

Identificación del producto
Marca: UGREEN
Referencia: 15609
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 46230ff1-f6db-4c89-8e0c-8a3960fb1ea5'; END IF;
UPDATE public.products SET name='UGREEN Power Bank PB561 10.000 mAh', description='Carga magnética y por cable.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
10.000 mAh, 37 Wh, carga magnética de 7,5 W y USB-C de hasta 20 W.

Identificación del producto
Marca: UGREEN
Referencia: 25919
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='4a01418f-1370-41cc-b41c-a5b1c73bfa33'::uuid AND model IS NOT DISTINCT FROM '25919' AND ( (name IS NOT DISTINCT FROM 'POWER BANK 10000MAH PB561' AND description IS NOT DISTINCT FROM 'Carga magnética y por cable

10.000 mAh, 37 Wh, carga magnética de 7,5 W y USB-C de hasta 20 W.

Identificación del producto
Marca: UGREEN
Referencia: 25919
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'POWER BANK 10000MAH PB561' AND description IS NOT DISTINCT FROM 'Carga magnética y por cable

10.000 mAh, 37 Wh, carga magnética de 7,5 W y USB-C de hasta 20 W.

Identificación del producto
Marca: UGREEN
Referencia: 25919
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'UGREEN Power Bank PB561 10.000 mAh' AND description IS NOT DISTINCT FROM 'Carga magnética y por cable.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
10.000 mAh, 37 Wh, carga magnética de 7,5 W y USB-C de hasta 20 W.

Identificación del producto
Marca: UGREEN
Referencia: 25919
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 4a01418f-1370-41cc-b41c-a5b1c73bfa33'; END IF;
UPDATE public.products SET name='UGREEN Soporte LP134 para tablet y celular 4–13 pulgadas', description='Tu pantalla en el ángulo adecuado.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Soporte plegable de aluminio para equipos de 4 a 13 pulgadas, giro de 360° y ángulo ajustable.

Identificación del producto
Marca: UGREEN
Referencia: LP134
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='4c1fefb0-8cea-48f7-a1d5-566ec3301bd3'::uuid AND model IS NOT DISTINCT FROM 'LP134' AND ( (name IS NOT DISTINCT FROM 'Soporte para tablet y celular de 4″–13″' AND description IS NOT DISTINCT FROM 'Tu pantalla en el ángulo adecuado

Soporte plegable de aluminio para equipos de 4 a 13 pulgadas, giro de 360° y ángulo ajustable.

Identificación del producto
Marca: UGREEN
Referencia: LP134
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'Soporte para tablet y celular de 4″–13″' AND description IS NOT DISTINCT FROM 'Tu pantalla en el ángulo adecuado

Soporte plegable de aluminio para equipos de 4 a 13 pulgadas, giro de 360° y ángulo ajustable.

Identificación del producto
Marca: UGREEN
Referencia: LP134
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'UGREEN Soporte LP134 para tablet y celular 4–13 pulgadas' AND description IS NOT DISTINCT FROM 'Tu pantalla en el ángulo adecuado.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Soporte plegable de aluminio para equipos de 4 a 13 pulgadas, giro de 360° y ángulo ajustable.

Identificación del producto
Marca: UGREEN
Referencia: LP134
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 4c1fefb0-8cea-48f7-a1d5-566ec3301bd3'; END IF;
UPDATE public.products SET name='UGREEN Hub CM498 9 en 1', description='Más conexiones desde USB-C.

Centraliza conexiones y reduce la necesidad de intercambiar accesorios constantemente.

Especificaciones técnicas
Hub de nueve puertos con HDMI 4K y VGA; verifica funciones admitidas por tu equipo.

Identificación del producto
Marca: UGREEN
Referencia: 15600
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='4e16ea2f-1a70-4fba-915a-d04021fb2db0'::uuid AND model IS NOT DISTINCT FROM '15600' AND ( (name IS NOT DISTINCT FROM 'HUB 9 PUERTOS MULTIFUNCION 4K TIPO C CM498 15600 UGREEN' AND description IS NOT DISTINCT FROM 'Más conexiones desde USB-C

Hub de nueve puertos con HDMI 4K y VGA; verifica funciones admitidas por tu equipo.

Identificación del producto
Marca: UGREEN
Referencia: 15600
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.') OR  (name IS NOT DISTINCT FROM 'HUB 9 PUERTOS MULTIFUNCION 4K TIPO C CM498 15600 UGREEN' AND description IS NOT DISTINCT FROM 'Más conexiones desde USB-C

Hub de nueve puertos con HDMI 4K y VGA; verifica funciones admitidas por tu equipo.

Identificación del producto
Marca: UGREEN
Referencia: 15600
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Hub CM498 9 en 1' AND description IS NOT DISTINCT FROM 'Más conexiones desde USB-C.

Centraliza conexiones y reduce la necesidad de intercambiar accesorios constantemente.

Especificaciones técnicas
Hub de nueve puertos con HDMI 4K y VGA; verifica funciones admitidas por tu equipo.

Identificación del producto
Marca: UGREEN
Referencia: 15600
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 4e16ea2f-1a70-4fba-915a-d04021fb2db0'; END IF;
UPDATE public.products SET name='UGREEN Cable retráctil Nexode L531 100 W 1 m', description='Carga sin cables enredados.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable retráctil Nexode de 1 m y hasta 100 W.

Identificación del producto
Marca: UGREEN
Referencia: 65905
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='52cc861e-29cf-4940-b05f-557af92c2232'::uuid AND model IS NOT DISTINCT FROM '65905' AND ( (name IS NOT DISTINCT FROM 'CABLE DE DATOS TIPO C RETRACTIL NEXODE L531 65905 CARGA RAPIDA 100W 1m UGREEN' AND description IS NOT DISTINCT FROM 'Carga sin cables enredados

Cable retráctil Nexode de 1 m y hasta 100 W.

Identificación del producto
Marca: UGREEN
Referencia: 65905
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'CABLE DE DATOS TIPO C RETRACTIL NEXODE L531 65905 CARGA RAPIDA 100W 1m UGREEN' AND description IS NOT DISTINCT FROM 'Carga sin cables enredados

Cable retráctil Nexode de 1 m y hasta 100 W.

Identificación del producto
Marca: UGREEN
Referencia: 65905
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable retráctil Nexode L531 100 W 1 m' AND description IS NOT DISTINCT FROM 'Carga sin cables enredados.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable retráctil Nexode de 1 m y hasta 100 W.

Identificación del producto
Marca: UGREEN
Referencia: 65905
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 52cc861e-29cf-4940-b05f-557af92c2232'; END IF;
UPDATE public.products SET name='UGREEN Cargador Nexode Pro X740 45 W', description='Potencia compacta Nexode Pro.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Hasta 45 W en un puerto; la ficha indica soporte PD, PPS y otros protocolos.

Identificación del producto
Marca: UGREEN
Referencia: X740
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='52cf1a22-3949-47d8-9e4d-ae12c29e1f46'::uuid AND model IS NOT DISTINCT FROM 'X740' AND ( (name IS NOT DISTINCT FROM 'CARGADOR UGREEN 45W NEXODE PRO' AND description IS NOT DISTINCT FROM 'Potencia compacta Nexode Pro

Hasta 45 W en un puerto; la ficha indica soporte PD, PPS y otros protocolos.

Identificación del producto
Marca: UGREEN
Referencia: X740
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'CARGADOR UGREEN 45W NEXODE PRO' AND description IS NOT DISTINCT FROM 'Potencia compacta Nexode Pro

Hasta 45 W en un puerto; la ficha indica soporte PD, PPS y otros protocolos.

Identificación del producto
Marca: UGREEN
Referencia: X740
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador Nexode Pro X740 45 W' AND description IS NOT DISTINCT FROM 'Potencia compacta Nexode Pro.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Hasta 45 W en un puerto; la ficha indica soporte PD, PPS y otros protocolos.

Identificación del producto
Marca: UGREEN
Referencia: X740
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 52cf1a22-3949-47d8-9e4d-ae12c29e1f46'; END IF;
UPDATE public.products SET name='UGREEN Cable USB-A a USB-B US135', description='Conecta tu impresora con facilidad.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-A a USB-B de 2 m, USB 2.0 y blindaje contra interferencias.

Identificación del producto
Marca: UGREEN
Referencia: US135
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='53ed89eb-1060-452b-94ec-2f446ead31c4'::uuid AND model IS NOT DISTINCT FROM 'US135' AND ( (name IS NOT DISTINCT FROM 'Cable USB-A macho a USB-B macho' AND description IS NOT DISTINCT FROM 'Conecta tu impresora con facilidad

Cable USB-A a USB-B de 2 m, USB 2.0 y blindaje contra interferencias.

Identificación del producto
Marca: UGREEN
Referencia: US135
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'Cable USB-A macho a USB-B macho' AND description IS NOT DISTINCT FROM 'Conecta tu impresora con facilidad

Cable USB-A a USB-B de 2 m, USB 2.0 y blindaje contra interferencias.

Identificación del producto
Marca: UGREEN
Referencia: US135
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable USB-A a USB-B US135' AND description IS NOT DISTINCT FROM 'Conecta tu impresora con facilidad.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-A a USB-B de 2 m, USB 2.0 y blindaje contra interferencias.

Identificación del producto
Marca: UGREEN
Referencia: US135
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 53ed89eb-1060-452b-94ec-2f446ead31c4'; END IF;
UPDATE public.products SET name='UGREEN Rastreador Smart Finder CM816', description='Encuentra tus objetos personales.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Rastreador Smart Finder compatible con iOS según el registro.

Identificación del producto
Marca: UGREEN
Referencia: CM816
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='5423fc77-ae37-4bff-89b6-87c09553babe'::uuid AND model IS NOT DISTINCT FROM 'CM816' AND ( (name IS NOT DISTINCT FROM 'Rastreador inteligente Smart Finder' AND description IS NOT DISTINCT FROM 'Encuentra tus objetos personales

Rastreador Smart Finder compatible con iOS según el registro.

Identificación del producto
Marca: UGREEN
Referencia: CM816
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'Rastreador inteligente Smart Finder' AND description IS NOT DISTINCT FROM 'Encuentra tus objetos personales

Rastreador Smart Finder compatible con iOS según el registro.

Identificación del producto
Marca: UGREEN
Referencia: CM816
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'UGREEN Rastreador Smart Finder CM816' AND description IS NOT DISTINCT FROM 'Encuentra tus objetos personales.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Rastreador Smart Finder compatible con iOS según el registro.

Identificación del producto
Marca: UGREEN
Referencia: CM816
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 5423fc77-ae37-4bff-89b6-87c09553babe'; END IF;
UPDATE public.products SET name='UGREEN Audífonos FitBuds WS213 negros', description='Audio inalámbrico para tu rutina.

Integra el audio en tu rutina de entretenimiento o trabajo.

Especificaciones técnicas
FitBuds negros con Bluetooth 6.0 según la ficha existente.

Identificación del producto
Marca: UGREEN
Referencia: 65655
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='555bcdb3-d5b0-4b78-b052-76c1b6634997'::uuid AND model IS NOT DISTINCT FROM '65655' AND ( (name IS NOT DISTINCT FROM 'AUDIFONOS BLUETOOTH FITBUDS WS213 65655 UGREEN NEGRO' AND description IS NOT DISTINCT FROM 'Audio inalámbrico para tu rutina

FitBuds negros con Bluetooth 6.0 según la ficha existente.

Identificación del producto
Marca: UGREEN
Referencia: 65655
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.') OR  (name IS NOT DISTINCT FROM 'AUDIFONOS BLUETOOTH FITBUDS WS213 65655 UGREEN NEGRO' AND description IS NOT DISTINCT FROM 'Audio inalámbrico para tu rutina

FitBuds negros con Bluetooth 6.0 según la ficha existente.

Identificación del producto
Marca: UGREEN
Referencia: 65655
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.') OR  (name IS NOT DISTINCT FROM 'UGREEN Audífonos FitBuds WS213 negros' AND description IS NOT DISTINCT FROM 'Audio inalámbrico para tu rutina.

Integra el audio en tu rutina de entretenimiento o trabajo.

Especificaciones técnicas
FitBuds negros con Bluetooth 6.0 según la ficha existente.

Identificación del producto
Marca: UGREEN
Referencia: 65655
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 555bcdb3-d5b0-4b78-b052-76c1b6634997'; END IF;
UPDATE public.products SET name='UGREEN Estación de carga magnética UNO W709 2 en 1', description='Organiza tu espacio de carga.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Estación magnética UNO 2 en 1 con tecnología Qi2 para dispositivos compatibles.

Identificación del producto
Marca: UGREEN
Referencia: W709
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='5560da62-1124-4b5b-8d49-8d2e1b7e11df'::uuid AND model IS NOT DISTINCT FROM 'W709' AND ( (name IS NOT DISTINCT FROM 'Estación de carga magnética Uno 2 en 1' AND description IS NOT DISTINCT FROM 'Organiza tu espacio de carga

Estación magnética UNO 2 en 1 con tecnología Qi2 para dispositivos compatibles.

Identificación del producto
Marca: UGREEN
Referencia: W709
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Estación de carga magnética Uno 2 en 1' AND description IS NOT DISTINCT FROM 'Organiza tu espacio de carga

Estación magnética UNO 2 en 1 con tecnología Qi2 para dispositivos compatibles.

Identificación del producto
Marca: UGREEN
Referencia: W709
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Estación de carga magnética UNO W709 2 en 1' AND description IS NOT DISTINCT FROM 'Organiza tu espacio de carga.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Estación magnética UNO 2 en 1 con tecnología Qi2 para dispositivos compatibles.

Identificación del producto
Marca: UGREEN
Referencia: W709
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 5560da62-1124-4b5b-8d49-8d2e1b7e11df'; END IF;
UPDATE public.products SET name='UGREEN Power Bank PB770 48.000 mAh 300 W', description='Reserva de energía para jornadas largas.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
48.000 mAh, hasta 300 W, batería LiFePO4, pantalla digital y luz con modo SOS.

Identificación del producto
Marca: UGREEN
Referencia: PB770
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='56988ba2-39b7-49e3-acd4-a052a1d28ff4'::uuid AND model IS NOT DISTINCT FROM 'PB770' AND ( (name IS NOT DISTINCT FROM 'Power Bank de 48.000 mAh • Potencia máxima de 300W •' AND description IS NOT DISTINCT FROM 'Reserva de energía para jornadas largas

48.000 mAh, hasta 300 W, batería LiFePO4, pantalla digital y luz con modo SOS.

Identificación del producto
Marca: UGREEN
Referencia: PB770
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'Power Bank de 48.000 mAh • Potencia máxima de 300W •' AND description IS NOT DISTINCT FROM 'Reserva de energía para jornadas largas

48.000 mAh, hasta 300 W, batería LiFePO4, pantalla digital y luz con modo SOS.

Identificación del producto
Marca: UGREEN
Referencia: PB770
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'UGREEN Power Bank PB770 48.000 mAh 300 W' AND description IS NOT DISTINCT FROM 'Reserva de energía para jornadas largas.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
48.000 mAh, hasta 300 W, batería LiFePO4, pantalla digital y luz con modo SOS.

Identificación del producto
Marca: UGREEN
Referencia: PB770
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 56988ba2-39b7-49e3-acd4-a052a1d28ff4'; END IF;
UPDATE public.products SET name='UGREEN Cargador Nexode Pro X757 100 W con cable', description='Carga potente con cable incluido.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Nexode Pro X757 de 100 W y tres puertos de carga.

Identificación del producto
Marca: UGREEN
Referencia: 25873
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='5f6c2894-b0d3-4751-8c22-e153a4b3a85f'::uuid AND model IS NOT DISTINCT FROM '25873' AND ( (name IS NOT DISTINCT FROM 'Cargador Nexode Pro X757 100w + cable' AND description IS NOT DISTINCT FROM 'Carga potente con cable incluido

Nexode Pro X757 de 100 W y tres puertos de carga.

Identificación del producto
Marca: UGREEN
Referencia: 25873
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Cargador Nexode Pro X757 100w + cable' AND description IS NOT DISTINCT FROM 'Carga potente con cable incluido

Nexode Pro X757 de 100 W y tres puertos de carga.

Identificación del producto
Marca: UGREEN
Referencia: 25873
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador Nexode Pro X757 100 W con cable' AND description IS NOT DISTINCT FROM 'Carga potente con cable incluido.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Nexode Pro X757 de 100 W y tres puertos de carga.

Identificación del producto
Marca: UGREEN
Referencia: 25873
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 5f6c2894-b0d3-4751-8c22-e153a4b3a85f'; END IF;
UPDATE public.products SET name='UGREEN Conectores RJ45 Cat 6 NW120 sin blindaje', description='Prepara tus conexiones de red.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
Conectores RJ45 Cat 6 sin blindaje; presentación de 100 unidades según el registro.

Identificación del producto
Marca: UGREEN
Referencia: X100, NW120
Categoría: VARIOS

Compatibilidad y uso
Comprueba las interfaces y dimensiones requeridas antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='618e38ea-9fdb-49dd-8221-de7c6df6508d'::uuid AND model IS NOT DISTINCT FROM 'X100, NW120' AND ( (name IS NOT DISTINCT FROM 'JACK RJ45 CAT6 SIN BLINDAJE' AND description IS NOT DISTINCT FROM 'Prepara tus conexiones de red

Conectores RJ45 Cat 6 sin blindaje; presentación de 100 unidades según el registro.

Identificación del producto
Marca: UGREEN
Referencia: X100, NW120
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'JACK RJ45 CAT6 SIN BLINDAJE' AND description IS NOT DISTINCT FROM 'Prepara tus conexiones de red

Conectores RJ45 Cat 6 sin blindaje; presentación de 100 unidades según el registro.

Identificación del producto
Marca: UGREEN
Referencia: X100, NW120
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'UGREEN Conectores RJ45 Cat 6 NW120 sin blindaje' AND description IS NOT DISTINCT FROM 'Prepara tus conexiones de red.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
Conectores RJ45 Cat 6 sin blindaje; presentación de 100 unidades según el registro.

Identificación del producto
Marca: UGREEN
Referencia: X100, NW120
Categoría: VARIOS

Compatibilidad y uso
Comprueba las interfaces y dimensiones requeridas antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 618e38ea-9fdb-49dd-8221-de7c6df6508d'; END IF;
UPDATE public.products SET name='MARVO Teclado Saber 65 KG965W negro', description='Un escritorio compacto y personalizable.

Organiza tu espacio de escritura y juego con un teclado adecuado a tus preferencias.

Especificaciones técnicas
Teclado identificado en el catálogo como Saber 65; configuración y referencia exacta por confirmar.

Identificación del producto
Marca: MARVO
Referencia: KG965W
Categoría: TECLADOS MECÁNICOS

Compatibilidad y uso
Comprueba distribución, conexión y sistema operativo antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='61b8e255-37bb-484f-b314-67902e921742'::uuid AND model IS NOT DISTINCT FROM 'KG965W' AND ( (name IS NOT DISTINCT FROM 'Teclado mecánico Marvo Saber 65 KG965W BK NEGRO' AND description IS NOT DISTINCT FROM 'Un escritorio compacto y personalizable

Teclado mecánico Saber 65 con 68 teclas, conexión triple y RGB según la ficha.

Identificación del producto
Marca: MARVO
Referencia: KG965W
Categoría: TECLADOS MECÁNICOS') OR  (name IS NOT DISTINCT FROM 'Teclado mecánico Marvo Saber 65 KG965W BK NEGRO' AND description IS NOT DISTINCT FROM 'Un escritorio compacto y personalizable

Teclado mecánico Saber 65 con 68 teclas, conexión triple y RGB según la ficha.

Identificación del producto
Marca: MARVO
Referencia: KG965W
Categoría: TECLADOS MECÁNICOS') OR  (name IS NOT DISTINCT FROM 'MARVO Teclado Saber 65 KG965W negro' AND description IS NOT DISTINCT FROM 'Un escritorio compacto y personalizable.

Organiza tu espacio de escritura y juego con un teclado adecuado a tus preferencias.

Especificaciones técnicas
Teclado identificado en el catálogo como Saber 65; configuración y referencia exacta por confirmar.

Identificación del producto
Marca: MARVO
Referencia: KG965W
Categoría: TECLADOS MECÁNICOS

Compatibilidad y uso
Comprueba distribución, conexión y sistema operativo antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 61b8e255-37bb-484f-b314-67902e921742'; END IF;
UPDATE public.products SET name='UGREEN Hub CM195 7 en 1', description='Conecta más accesorios.

Centraliza conexiones y reduce la necesidad de intercambiar accesorios constantemente.

Especificaciones técnicas
Hub 7 en 1 con HDMI hasta 4K a 30 Hz y puertos de datos hasta 5 Gbps.

Identificación del producto
Marca: UGREEN
Referencia: CM195
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='621a820b-897e-44fc-9345-8601f8802ee6'::uuid AND model IS NOT DISTINCT FROM 'CM195' AND ( (name IS NOT DISTINCT FROM 'HUB 7 EN 1' AND description IS NOT DISTINCT FROM 'Conecta más accesorios

Hub 7 en 1 con HDMI hasta 4K a 30 Hz y puertos de datos hasta 5 Gbps.

Identificación del producto
Marca: UGREEN
Referencia: CM195
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.') OR  (name IS NOT DISTINCT FROM 'HUB 7 EN 1' AND description IS NOT DISTINCT FROM 'Conecta más accesorios

Hub 7 en 1 con HDMI hasta 4K a 30 Hz y puertos de datos hasta 5 Gbps.

Identificación del producto
Marca: UGREEN
Referencia: CM195
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Hub CM195 7 en 1' AND description IS NOT DISTINCT FROM 'Conecta más accesorios.

Centraliza conexiones y reduce la necesidad de intercambiar accesorios constantemente.

Especificaciones técnicas
Hub 7 en 1 con HDMI hasta 4K a 30 Hz y puertos de datos hasta 5 Gbps.

Identificación del producto
Marca: UGREEN
Referencia: CM195
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 621a820b-897e-44fc-9345-8601f8802ee6'; END IF;
UPDATE public.products SET name='UGREEN Cable USB-C acodado 100 W', description='Carga cómoda en espacios reducidos.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-C a USB-C acodado de 1 m, trenzado y hasta 100 W.

Identificación del producto
Marca: UGREEN
Referencia: 70643
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='68e0c65a-d206-4915-8db0-83dd3ed172a2'::uuid AND model IS NOT DISTINCT FROM '70643' AND ( (name IS NOT DISTINCT FROM 'CABLE UGREEN 100W 5A EN L' AND description IS NOT DISTINCT FROM 'Carga cómoda en espacios reducidos

Cable USB-C a USB-C acodado de 1 m, trenzado y hasta 100 W.

Identificación del producto
Marca: UGREEN
Referencia: 70643
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'CABLE UGREEN 100W 5A EN L' AND description IS NOT DISTINCT FROM 'Carga cómoda en espacios reducidos

Cable USB-C a USB-C acodado de 1 m, trenzado y hasta 100 W.

Identificación del producto
Marca: UGREEN
Referencia: 70643
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable USB-C acodado 100 W' AND description IS NOT DISTINCT FROM 'Carga cómoda en espacios reducidos.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-C a USB-C acodado de 1 m, trenzado y hasta 100 W.

Identificación del producto
Marca: UGREEN
Referencia: 70643
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 68e0c65a-d206-4915-8db0-83dd3ed172a2'; END IF;
UPDATE public.products SET name='UGREEN Cable UNO USB-C a USB-C 100 W 3 m', description='Carga con mayor alcance.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable UNO negro de 3 m, hasta 100 W, 5 A y chip E-Marker.

Identificación del producto
Marca: UGREEN
Referencia: 35513
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='6ea87305-1702-4452-8eec-6085b3ef48bb'::uuid AND model IS NOT DISTINCT FROM '35513' AND ( (name IS NOT DISTINCT FROM 'Cable Uno USB-C a USB-C 100W 5A 3M' AND description IS NOT DISTINCT FROM 'Carga con mayor alcance

Cable UNO negro de 3 m, hasta 100 W, 5 A y chip E-Marker.

Identificación del producto
Marca: UGREEN
Referencia: 35513
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'Cable Uno USB-C a USB-C 100W 5A 3M' AND description IS NOT DISTINCT FROM 'Carga con mayor alcance

Cable UNO negro de 3 m, hasta 100 W, 5 A y chip E-Marker.

Identificación del producto
Marca: UGREEN
Referencia: 35513
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable UNO USB-C a USB-C 100 W 3 m' AND description IS NOT DISTINCT FROM 'Carga con mayor alcance.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable UNO negro de 3 m, hasta 100 W, 5 A y chip E-Marker.

Identificación del producto
Marca: UGREEN
Referencia: 35513
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 6ea87305-1702-4452-8eec-6085b3ef48bb'; END IF;
UPDATE public.products SET name='UGREEN Cargador Nexode CD244 65 W', description='Potencia para varios dispositivos.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Nexode de 65 W con tecnología GaN; confirma reparto de potencia por puerto.

Identificación del producto
Marca: UGREEN
Referencia: CD244
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.

Referencia de consulta
https://us.ugreen.com/products/65w-3-ports-gan-fast-charger' WHERE id='745f403a-f2ae-4c44-8684-5d63b421b365'::uuid AND model IS NOT DISTINCT FROM 'CD244' AND ( (name IS NOT DISTINCT FROM 'CARGADOR NEXODE 65W NORMAL' AND description IS NOT DISTINCT FROM 'Potencia para varios dispositivos

Nexode de 65 W con tecnología GaN; confirma reparto de potencia por puerto.

Identificación del producto
Marca: UGREEN
Referencia: CD244
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Referencia de consulta
https://us.ugreen.com/products/65w-3-ports-gan-fast-charger') OR  (name IS NOT DISTINCT FROM 'CARGADOR NEXODE 65W NORMAL' AND description IS NOT DISTINCT FROM 'Potencia para varios dispositivos

Nexode de 65 W con tecnología GaN; confirma reparto de potencia por puerto.

Identificación del producto
Marca: UGREEN
Referencia: CD244
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Referencia de consulta
https://us.ugreen.com/products/65w-3-ports-gan-fast-charger') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador Nexode CD244 65 W' AND description IS NOT DISTINCT FROM 'Potencia para varios dispositivos.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Nexode de 65 W con tecnología GaN; confirma reparto de potencia por puerto.

Identificación del producto
Marca: UGREEN
Referencia: CD244
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.

Referencia de consulta
https://us.ugreen.com/products/65w-3-ports-gan-fast-charger'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 745f403a-f2ae-4c44-8684-5d63b421b365'; END IF;
UPDATE public.products SET name='UGREEN Hub CM481 de siete puertos USB-A', description='Expande tus puertos USB.

Centraliza conexiones y reduce la necesidad de intercambiar accesorios constantemente.

Especificaciones técnicas
Hub con entrada USB-C, siete USB-A 3.0, hasta 5 Gbps y alimentación adicional de 12 V.

Identificación del producto
Marca: UGREEN
Referencia: CM481
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='77124626-967c-48ea-82f7-3f1411191e26'::uuid AND model IS NOT DISTINCT FROM 'CM481' AND ( (name IS NOT DISTINCT FROM 'Entrada: USB-CPuertos: 7 × USB-A 3.0' AND description IS NOT DISTINCT FROM 'Expande tus puertos USB

Hub con entrada USB-C, siete USB-A 3.0, hasta 5 Gbps y alimentación adicional de 12 V.

Identificación del producto
Marca: UGREEN
Referencia: CM481
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.') OR  (name IS NOT DISTINCT FROM 'Entrada: USB-CPuertos: 7 × USB-A 3.0' AND description IS NOT DISTINCT FROM 'Expande tus puertos USB

Hub con entrada USB-C, siete USB-A 3.0, hasta 5 Gbps y alimentación adicional de 12 V.

Identificación del producto
Marca: UGREEN
Referencia: CM481
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Hub CM481 de siete puertos USB-A' AND description IS NOT DISTINCT FROM 'Expande tus puertos USB.

Centraliza conexiones y reduce la necesidad de intercambiar accesorios constantemente.

Especificaciones técnicas
Hub con entrada USB-C, siete USB-A 3.0, hasta 5 Gbps y alimentación adicional de 12 V.

Identificación del producto
Marca: UGREEN
Referencia: CM481
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 77124626-967c-48ea-82f7-3f1411191e26'; END IF;
UPDATE public.products SET name='UGREEN Lector SD y microSD CM304', description='Accede a tus tarjetas de memoria.

Complementa tu estación de trabajo con una solución dedicada.

Especificaciones técnicas
Lector SD y microSD con USB-A 3.0, USB-C y función OTG.

Identificación del producto
Marca: UGREEN
Referencia: CM304
Categoría: PERIFÉRICOS

Compatibilidad y uso
Comprueba el sistema operativo, la conexión y las funciones admitidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='77c2cb4f-53fd-405e-9cb3-73c128bd60d4'::uuid AND model IS NOT DISTINCT FROM 'CM304' AND ( (name IS NOT DISTINCT FROM 'Lector de tarjetas 2 en 1' AND description IS NOT DISTINCT FROM 'Accede a tus tarjetas de memoria

Lector SD y microSD con USB-A 3.0, USB-C y función OTG.

Identificación del producto
Marca: UGREEN
Referencia: CM304
Categoría: PERIFÉRICOS') OR  (name IS NOT DISTINCT FROM 'Lector de tarjetas 2 en 1' AND description IS NOT DISTINCT FROM 'Accede a tus tarjetas de memoria

Lector SD y microSD con USB-A 3.0, USB-C y función OTG.

Identificación del producto
Marca: UGREEN
Referencia: CM304
Categoría: PERIFÉRICOS') OR  (name IS NOT DISTINCT FROM 'UGREEN Lector SD y microSD CM304' AND description IS NOT DISTINCT FROM 'Accede a tus tarjetas de memoria.

Complementa tu estación de trabajo con una solución dedicada.

Especificaciones técnicas
Lector SD y microSD con USB-A 3.0, USB-C y función OTG.

Identificación del producto
Marca: UGREEN
Referencia: CM304
Categoría: PERIFÉRICOS

Compatibilidad y uso
Comprueba el sistema operativo, la conexión y las funciones admitidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 77c2cb4f-53fd-405e-9cb3-73c128bd60d4'; END IF;
UPDATE public.products SET name='MARVO Teclado mecánico Saber 61 KG933G SP', description='Control mecánico en formato compacto.

Organiza tu espacio de escritura y juego con un teclado adecuado a tus preferencias.

Especificaciones técnicas
MARVO Saber 61 con teclas ABS de doble inyección y anti-ghosting según la ficha.

Identificación del producto
Marca: MARVO
Referencia: KG933G SP
Categoría: TECLADOS MECÁNICOS

Compatibilidad y uso
Comprueba distribución, conexión y sistema operativo antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='793a3f37-f1c1-440a-be23-b0f85cf57b04'::uuid AND model IS NOT DISTINCT FROM 'KG933G SP' AND ( (name IS NOT DISTINCT FROM 'eclado Mecánico MARVO Saber 61 (KG933G SP)' AND description IS NOT DISTINCT FROM 'Control mecánico en formato compacto

MARVO Saber 61 con teclas ABS de doble inyección y anti-ghosting según la ficha.

Identificación del producto
Marca: MARVO
Referencia: KG933G SP
Categoría: TECLADOS MECÁNICOS') OR  (name IS NOT DISTINCT FROM 'eclado Mecánico MARVO Saber 61 (KG933G SP)' AND description IS NOT DISTINCT FROM 'Control mecánico en formato compacto

MARVO Saber 61 con teclas ABS de doble inyección y anti-ghosting según la ficha.

Identificación del producto
Marca: MARVO
Referencia: KG933G SP
Categoría: TECLADOS MECÁNICOS') OR  (name IS NOT DISTINCT FROM 'MARVO Teclado mecánico Saber 61 KG933G SP' AND description IS NOT DISTINCT FROM 'Control mecánico en formato compacto.

Organiza tu espacio de escritura y juego con un teclado adecuado a tus preferencias.

Especificaciones técnicas
MARVO Saber 61 con teclas ABS de doble inyección y anti-ghosting según la ficha.

Identificación del producto
Marca: MARVO
Referencia: KG933G SP
Categoría: TECLADOS MECÁNICOS

Compatibilidad y uso
Comprueba distribución, conexión y sistema operativo antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 793a3f37-f1c1-440a-be23-b0f85cf57b04'; END IF;
UPDATE public.products SET name='UGREEN Cargador UNO CD359 30 W', description='Carga compacta con diseño robot.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Cargador UNO de 30 W con un puerto USB-C.

Identificación del producto
Marca: UGREEN
Referencia: CD359
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='7b08ac82-67d2-48e0-aec1-30c035a4afb0'::uuid AND model IS NOT DISTINCT FROM 'CD359' AND ( (name IS NOT DISTINCT FROM 'CARGADOR UGREEN ROBOT 30W' AND description IS NOT DISTINCT FROM 'Carga compacta con diseño robot

Cargador UNO de 30 W con un puerto USB-C.

Identificación del producto
Marca: UGREEN
Referencia: CD359
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'CARGADOR UGREEN ROBOT 30W' AND description IS NOT DISTINCT FROM 'Carga compacta con diseño robot

Cargador UNO de 30 W con un puerto USB-C.

Identificación del producto
Marca: UGREEN
Referencia: CD359
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador UNO CD359 30 W' AND description IS NOT DISTINCT FROM 'Carga compacta con diseño robot.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Cargador UNO de 30 W con un puerto USB-C.

Identificación del producto
Marca: UGREEN
Referencia: CD359
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 7b08ac82-67d2-48e0-aec1-30c035a4afb0'; END IF;
UPDATE public.products SET name='ANKER Cargador GaN A2697 140 W con pantalla', description='Potencia y control en pantalla.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Potencia total de hasta 140 W; tres USB-C y un USB-A. USB-C1 y C2 hasta 140 W individualmente; USB-C3 hasta 40 W; USB-A hasta 33 W. Entrada 100–240 V. Incluye cable USB-C.

Identificación del producto
Marca: ANKER
Referencia: A2697
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Cable USB-C incluido con el cargador.

Referencia de consulta
https://www.anker.com/products/a2697-anker-charger-140w-4-port' WHERE id='7d2b6d9d-d21b-4a14-a436-3569120e6d93'::uuid AND model IS NOT DISTINCT FROM 'A2697' AND ( (name IS NOT DISTINCT FROM 'Anker 140w Cargador Gan Usb-c 4 Puertos Con Pantalla Y Cable' AND description IS NOT DISTINCT FROM 'Potencia y control en pantalla

Anker GaN de 140 W, cuatro puertos, pantalla y cable incluido.

Identificación del producto
Marca: ANKER
Referencia: A2697
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Anker 140w Cargador Gan Usb-c 4 Puertos Con Pantalla Y Cable' AND description IS NOT DISTINCT FROM 'Potencia y control en pantalla

Anker GaN de 140 W, cuatro puertos, pantalla y cable incluido.

Identificación del producto
Marca: ANKER
Referencia: A2697
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'ANKER Cargador GaN A2697 140 W con pantalla' AND description IS NOT DISTINCT FROM 'Potencia y control en pantalla.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Potencia total de hasta 140 W; tres USB-C y un USB-A. USB-C1 y C2 hasta 140 W individualmente; USB-C3 hasta 40 W; USB-A hasta 33 W. Entrada 100–240 V. Incluye cable USB-C.

Identificación del producto
Marca: ANKER
Referencia: A2697
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Cable USB-C incluido con el cargador.

Referencia de consulta
https://www.anker.com/products/a2697-anker-charger-140w-4-port'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 7d2b6d9d-d21b-4a14-a436-3569120e6d93'; END IF;
UPDATE public.products SET name='UGREEN Power Bank Nexode PB721 20.000 mAh 130 W', description='Energía para varios equipos.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
20.000 mAh, hasta 130 W totales, dos USB-C, un USB-A y pantalla digital.

Identificación del producto
Marca: UGREEN
Referencia: PB721
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='7e66e7f3-0b9d-4070-a011-e2067c93dfb7'::uuid AND model IS NOT DISTINCT FROM 'PB721' AND ( (name IS NOT DISTINCT FROM 'Power Bank Nexode de 20.000 mAh • Potencia total de hasta 130W' AND description IS NOT DISTINCT FROM 'Energía para varios equipos

20.000 mAh, hasta 130 W totales, dos USB-C, un USB-A y pantalla digital.

Identificación del producto
Marca: UGREEN
Referencia: PB721
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'Power Bank Nexode de 20.000 mAh • Potencia total de hasta 130W' AND description IS NOT DISTINCT FROM 'Energía para varios equipos

20.000 mAh, hasta 130 W totales, dos USB-C, un USB-A y pantalla digital.

Identificación del producto
Marca: UGREEN
Referencia: PB721
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'UGREEN Power Bank Nexode PB721 20.000 mAh 130 W' AND description IS NOT DISTINCT FROM 'Energía para varios equipos.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
20.000 mAh, hasta 130 W totales, dos USB-C, un USB-A y pantalla digital.

Identificación del producto
Marca: UGREEN
Referencia: PB721
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 7e66e7f3-0b9d-4070-a011-e2067c93dfb7'; END IF;
UPDATE public.products SET name='MARVO Saber 65 negro (referencia por confirmar)', description='Personaliza tu escritorio.

Organiza tu espacio de escritura y juego con un teclado adecuado a tus preferencias.

Especificaciones técnicas
La referencia del registro no permite confirmar el modelo exacto ni sus prestaciones.

Identificación del producto
Marca: MARVO
Referencia: G965W BK
Categoría: TECLADOS MECÁNICOS

Compatibilidad y uso
Comprueba distribución, conexión y sistema operativo antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='8062c78f-5e2d-4024-967b-ddae7bc8ec47'::uuid AND model IS NOT DISTINCT FROM 'G965W BK' AND ( (name IS NOT DISTINCT FROM 'Teclado mecánico Marvo Saber 65 KG965W BK' AND description IS NOT DISTINCT FROM 'Personaliza tu escritorio

Saber 65 de 68 teclas con conexión triple, RGB y batería anunciada de 4.000 mAh.

Identificación del producto
Marca: MARVO
Referencia: G965W BK
Categoría: TECLADOS MECÁNICOS') OR  (name IS NOT DISTINCT FROM 'Teclado mecánico Marvo Saber 65 KG965W BK' AND description IS NOT DISTINCT FROM 'Personaliza tu escritorio

Saber 65 de 68 teclas con conexión triple, RGB y batería anunciada de 4.000 mAh.

Identificación del producto
Marca: MARVO
Referencia: G965W BK
Categoría: TECLADOS MECÁNICOS') OR  (name IS NOT DISTINCT FROM 'MARVO Saber 65 negro (referencia por confirmar)' AND description IS NOT DISTINCT FROM 'Personaliza tu escritorio.

Organiza tu espacio de escritura y juego con un teclado adecuado a tus preferencias.

Especificaciones técnicas
La referencia del registro no permite confirmar el modelo exacto ni sus prestaciones.

Identificación del producto
Marca: MARVO
Referencia: G965W BK
Categoría: TECLADOS MECÁNICOS

Compatibilidad y uso
Comprueba distribución, conexión y sistema operativo antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 8062c78f-5e2d-4024-967b-ddae7bc8ec47'; END IF;
UPDATE public.products SET name='UGREEN Cable USB-A a USB-C US287', description='Carga y sincroniza tus dispositivos.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-A a USB-C negro de 2 m, hasta 3 A y datos hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: US287
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='8300928e-5c90-4d5c-9970-d841706faa07'::uuid AND model IS NOT DISTINCT FROM 'US287' AND ( (name IS NOT DISTINCT FROM 'Cable USB-A a USB-C' AND description IS NOT DISTINCT FROM 'Carga y sincroniza tus dispositivos

Cable USB-A a USB-C negro de 2 m, hasta 3 A y datos hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: US287
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'Cable USB-A a USB-C' AND description IS NOT DISTINCT FROM 'Carga y sincroniza tus dispositivos

Cable USB-A a USB-C negro de 2 m, hasta 3 A y datos hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: US287
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable USB-A a USB-C US287' AND description IS NOT DISTINCT FROM 'Carga y sincroniza tus dispositivos.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-A a USB-C negro de 2 m, hasta 3 A y datos hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: US287
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 8300928e-5c90-4d5c-9970-d841706faa07'; END IF;
UPDATE public.products SET name='UGREEN Cargador vehicular CD293 130 W', description='Potencia para el vehículo.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
130 W totales, dos USB-C y un USB-A, entrada 12/24 V y cable incluido.

Identificación del producto
Marca: UGREEN
Referencia: CD293
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='86ff7ce8-f538-4a16-a95b-ee648632d2ce'::uuid AND model IS NOT DISTINCT FROM 'CD293' AND ( (name IS NOT DISTINCT FROM 'Cargador vehicular 130W' AND description IS NOT DISTINCT FROM 'Potencia para el vehículo

130 W totales, dos USB-C y un USB-A, entrada 12/24 V y cable incluido.

Identificación del producto
Marca: UGREEN
Referencia: CD293
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Cargador vehicular 130W' AND description IS NOT DISTINCT FROM 'Potencia para el vehículo

130 W totales, dos USB-C y un USB-A, entrada 12/24 V y cable incluido.

Identificación del producto
Marca: UGREEN
Referencia: CD293
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador vehicular CD293 130 W' AND description IS NOT DISTINCT FROM 'Potencia para el vehículo.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
130 W totales, dos USB-C y un USB-A, entrada 12/24 V y cable incluido.

Identificación del producto
Marca: UGREEN
Referencia: CD293
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 86ff7ce8-f538-4a16-a95b-ee648632d2ce'; END IF;
UPDATE public.products SET name='UGREEN Cargador X517 25 W', description='Carga compacta de 25 W.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
USB-C, tecnología GaN y enchufe americano fijo.

Identificación del producto
Marca: UGREEN
Referencia: 75955
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='89989750-eb11-46a3-a863-8ef910d20daa'::uuid AND model IS NOT DISTINCT FROM '75955' AND ( (name IS NOT DISTINCT FROM 'Cargador  de 25w X517' AND description IS NOT DISTINCT FROM 'Carga compacta de 25 W

USB-C, tecnología GaN y enchufe americano fijo.

Identificación del producto
Marca: UGREEN
Referencia: 75955
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Cargador  de 25w X517' AND description IS NOT DISTINCT FROM 'Carga compacta de 25 W

USB-C, tecnología GaN y enchufe americano fijo.

Identificación del producto
Marca: UGREEN
Referencia: 75955
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador X517 25 W' AND description IS NOT DISTINCT FROM 'Carga compacta de 25 W.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
USB-C, tecnología GaN y enchufe americano fijo.

Identificación del producto
Marca: UGREEN
Referencia: 75955
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 89989750-eb11-46a3-a863-8ef910d20daa'; END IF;
UPDATE public.products SET name='UGREEN Power Bank Nexode PB723 20.000 mAh 130 W', description='Energía con cable siempre a mano.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
20.000 mAh, hasta 130 W, cable USB-C integrado y pantalla digital.

Identificación del producto
Marca: UGREEN
Referencia: 55365B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='8c048772-8333-4be1-9325-483cb5d09db2'::uuid AND model IS NOT DISTINCT FROM '55365B' AND ( (name IS NOT DISTINCT FROM 'Power Bank Nexode de 20.000 mAh 130W PB723' AND description IS NOT DISTINCT FROM 'Energía con cable siempre a mano

20.000 mAh, hasta 130 W, cable USB-C integrado y pantalla digital.

Identificación del producto
Marca: UGREEN
Referencia: 55365B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'Power Bank Nexode de 20.000 mAh 130W PB723' AND description IS NOT DISTINCT FROM 'Energía con cable siempre a mano

20.000 mAh, hasta 130 W, cable USB-C integrado y pantalla digital.

Identificación del producto
Marca: UGREEN
Referencia: 55365B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'UGREEN Power Bank Nexode PB723 20.000 mAh 130 W' AND description IS NOT DISTINCT FROM 'Energía con cable siempre a mano.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
20.000 mAh, hasta 130 W, cable USB-C integrado y pantalla digital.

Identificación del producto
Marca: UGREEN
Referencia: 55365B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 8c048772-8333-4be1-9325-483cb5d09db2'; END IF;
UPDATE public.products SET name='ANKER Nano A121D 45 W con pantalla blanco', description='Carga compacta con información de potencia en pantalla y clavijas plegables.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
USB-C, Power Delivery hasta 45 W, ajuste de potencia según el equipo, pantalla no táctil.

Identificación del producto
Marca: ANKER
Referencia: A121D
Categoría: CARGADORES

Compatibilidad y uso
Teléfonos y otros dispositivos USB-C compatibles con PD. La potencia depende del dispositivo y cable.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='8dacc8a1-44f7-4a6d-900c-17fa2ae12570'::uuid AND model IS NOT DISTINCT FROM 'A121D' AND ( (name IS NOT DISTINCT FROM 'Cargador anker nano 45w con pantalla BLANCO' AND description IS NOT DISTINCT FROM 'Control de carga en color blanco

Anker Nano de hasta 45 W con pantalla y ajuste inteligente de potencia.

Identificación del producto
Marca: ANKER
Referencia: A121D
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Anker Nano 45 W con pantalla inteligente – Blanco' AND description IS NOT DISTINCT FROM 'Carga compacta con información de potencia en pantalla y clavijas plegables.

Especificaciones técnicas
USB-C, Power Delivery hasta 45 W, ajuste de potencia según el equipo, pantalla no táctil.

Compatibilidad y uso
Teléfonos y otros dispositivos USB-C compatibles con PD. La potencia depende del dispositivo y cable.

Contenido del paquete
Cargador; consulta si la presentación local incluye cable.') OR  (name IS NOT DISTINCT FROM 'ANKER Nano A121D 45 W con pantalla blanco' AND description IS NOT DISTINCT FROM 'Carga compacta con información de potencia en pantalla y clavijas plegables.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
USB-C, Power Delivery hasta 45 W, ajuste de potencia según el equipo, pantalla no táctil.

Identificación del producto
Marca: ANKER
Referencia: A121D
Categoría: CARGADORES

Compatibilidad y uso
Teléfonos y otros dispositivos USB-C compatibles con PD. La potencia depende del dispositivo y cable.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 8dacc8a1-44f7-4a6d-900c-17fa2ae12570'; END IF;
UPDATE public.products SET name='ANKER Nano A2147 30 W', description='Carga compacta para tu rutina.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Un puerto USB-C de hasta 30 W. Salidas fijas: 5 V/3 A, 9 V/3 A, 15 V/2 A y 20 V/1,5 A. Admite PPS.

Identificación del producto
Marca: ANKER
Referencia: A2147J21
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.

Referencia de consulta
https://www.anker.com/products/a2147' WHERE id='8f4ee625-cb3e-41f5-9489-103892a232ac'::uuid AND model IS NOT DISTINCT FROM 'A2147J21' AND ( (name IS NOT DISTINCT FROM 'Cargador anker nano 30w normal' AND description IS NOT DISTINCT FROM 'Carga compacta para tu rutina

Anker Nano de 30 W con tecnología GaN.

Identificación del producto
Marca: ANKER
Referencia: A2147J21
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Cargador anker nano 30w normal' AND description IS NOT DISTINCT FROM 'Carga compacta para tu rutina

Anker Nano de 30 W con tecnología GaN.

Identificación del producto
Marca: ANKER
Referencia: A2147J21
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'ANKER Nano A2147 30 W' AND description IS NOT DISTINCT FROM 'Carga compacta para tu rutina.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Un puerto USB-C de hasta 30 W. Salidas fijas: 5 V/3 A, 9 V/3 A, 15 V/2 A y 20 V/1,5 A. Admite PPS.

Identificación del producto
Marca: ANKER
Referencia: A2147J21
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.

Referencia de consulta
https://www.anker.com/products/a2147'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 8f4ee625-cb3e-41f5-9489-103892a232ac'; END IF;
UPDATE public.products SET name='UGREEN Cargador magnético W702 15 W', description='Carga sin conectar un cable al teléfono.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Cargador magnético inalámbrico W702 de hasta 15 W para equipos compatibles.

Identificación del producto
Marca: UGREEN
Referencia: 35316
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='94de4476-c8a7-496f-ac14-555edafd55e8'::uuid AND model IS NOT DISTINCT FROM '35316' AND ( (name IS NOT DISTINCT FROM 'CARGADOR INALAMBRICO MAGNETICO W702 35316 15W UGREEN' AND description IS NOT DISTINCT FROM 'Carga sin conectar un cable al teléfono

Cargador magnético inalámbrico W702 de hasta 15 W para equipos compatibles.

Identificación del producto
Marca: UGREEN
Referencia: 35316
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'CARGADOR INALAMBRICO MAGNETICO W702 35316 15W UGREEN' AND description IS NOT DISTINCT FROM 'Carga sin conectar un cable al teléfono

Cargador magnético inalámbrico W702 de hasta 15 W para equipos compatibles.

Identificación del producto
Marca: UGREEN
Referencia: 35316
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador magnético W702 15 W' AND description IS NOT DISTINCT FROM 'Carga sin conectar un cable al teléfono.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Cargador magnético inalámbrico W702 de hasta 15 W para equipos compatibles.

Identificación del producto
Marca: UGREEN
Referencia: 35316
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 94de4476-c8a7-496f-ac14-555edafd55e8'; END IF;
UPDATE public.products SET name='UGREEN Cargador Nexode Air X860 65 W', description='Potencia en formato ligero.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Nexode Air de 65 W con un puerto USB-C.

Identificación del producto
Marca: UGREEN
Referencia: X860
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='953b9884-2124-4ec4-8209-2cf9e5b4e244'::uuid AND model IS NOT DISTINCT FROM 'X860' AND ( (name IS NOT DISTINCT FROM 'CARGADOR UGREEN NEXODE AIR 65W' AND description IS NOT DISTINCT FROM 'Potencia en formato ligero

Nexode Air de 65 W con un puerto USB-C.

Identificación del producto
Marca: UGREEN
Referencia: X860
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'CARGADOR UGREEN NEXODE AIR 65W' AND description IS NOT DISTINCT FROM 'Potencia en formato ligero

Nexode Air de 65 W con un puerto USB-C.

Identificación del producto
Marca: UGREEN
Referencia: X860
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador Nexode Air X860 65 W' AND description IS NOT DISTINCT FROM 'Potencia en formato ligero.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Nexode Air de 65 W con un puerto USB-C.

Identificación del producto
Marca: UGREEN
Referencia: X860
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 953b9884-2124-4ec4-8209-2cf9e5b4e244'; END IF;
UPDATE public.products SET name='XTRIKE ME Teclado GK-989', description='Precisión para jugar y escribir.

Organiza tu espacio de escritura y juego con un teclado adecuado a tus preferencias.

Especificaciones técnicas
Teclado mecánico de 87 teclas, switches rojos, iluminación y anti-ghosting de 26 teclas.

Identificación del producto
Marca: XTRIKE ME
Referencia: GK-989
Categoría: TECLADOS MECÁNICOS

Compatibilidad y uso
Comprueba distribución, conexión y sistema operativo antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='98243a60-e51a-4546-8fb6-f06b26293a9b'::uuid AND model IS NOT DISTINCT FROM 'GK-989' AND ( (name IS NOT DISTINCT FROM 'TECLADO XTRIKE ME GK-989' AND description IS NOT DISTINCT FROM 'Precisión para jugar y escribir

Teclado mecánico de 87 teclas, switches rojos, iluminación y anti-ghosting de 26 teclas.

Identificación del producto
Marca: XTRIKE ME
Referencia: GK-989
Categoría: TECLADOS MECÁNICOS') OR  (name IS NOT DISTINCT FROM 'TECLADO XTRIKE ME GK-989' AND description IS NOT DISTINCT FROM 'Precisión para jugar y escribir

Teclado mecánico de 87 teclas, switches rojos, iluminación y anti-ghosting de 26 teclas.

Identificación del producto
Marca: XTRIKE ME
Referencia: GK-989
Categoría: TECLADOS MECÁNICOS') OR  (name IS NOT DISTINCT FROM 'XTRIKE ME Teclado GK-989' AND description IS NOT DISTINCT FROM 'Precisión para jugar y escribir.

Organiza tu espacio de escritura y juego con un teclado adecuado a tus preferencias.

Especificaciones técnicas
Teclado mecánico de 87 teclas, switches rojos, iluminación y anti-ghosting de 26 teclas.

Identificación del producto
Marca: XTRIKE ME
Referencia: GK-989
Categoría: TECLADOS MECÁNICOS

Compatibilidad y uso
Comprueba distribución, conexión y sistema operativo antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 98243a60-e51a-4546-8fb6-f06b26293a9b'; END IF;
UPDATE public.products SET name='UGREEN Cargador UNO CD359 30 W', description='Un robot para tu escritorio.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
UNO CD359 de 30 W con tecnología GaN.

Identificación del producto
Marca: UGREEN
Referencia: 15550
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='98c22439-b634-41ff-bed1-c527f5c99093'::uuid AND model IS NOT DISTINCT FROM '15550' AND ( (name IS NOT DISTINCT FROM 'CARGADOR UNO CD359 ROBOT 30W' AND description IS NOT DISTINCT FROM 'Un robot para tu escritorio

UNO CD359 de 30 W con tecnología GaN.

Identificación del producto
Marca: UGREEN
Referencia: 15550
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'CARGADOR UNO CD359 ROBOT 30W' AND description IS NOT DISTINCT FROM 'Un robot para tu escritorio

UNO CD359 de 30 W con tecnología GaN.

Identificación del producto
Marca: UGREEN
Referencia: 15550
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador UNO CD359 30 W' AND description IS NOT DISTINCT FROM 'Un robot para tu escritorio.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
UNO CD359 de 30 W con tecnología GaN.

Identificación del producto
Marca: UGREEN
Referencia: 15550
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 98c22439-b634-41ff-bed1-c527f5c99093'; END IF;
UPDATE public.products SET name='UGREEN Cable USB-A a Lightning US199 1 m negro', description='Conecta tus dispositivos Lightning.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-A a Lightning negro de 1 m y hasta 2,4 A.

Identificación del producto
Marca: UGREEN
Referencia: 60156
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='9a4bea4d-fe45-4da9-aeda-9543f01b5346'::uuid AND model IS NOT DISTINCT FROM '60156' AND ( (name IS NOT DISTINCT FROM 'CABLE DE DATOS USB A LIGHTING US199 60156 2.4A 1mt NEGRO UGREEN' AND description IS NOT DISTINCT FROM 'Conecta tus dispositivos Lightning

Cable USB-A a Lightning negro de 1 m y hasta 2,4 A.

Identificación del producto
Marca: UGREEN
Referencia: 60156
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'CABLE DE DATOS USB A LIGHTING US199 60156 2.4A 1mt NEGRO UGREEN' AND description IS NOT DISTINCT FROM 'Conecta tus dispositivos Lightning

Cable USB-A a Lightning negro de 1 m y hasta 2,4 A.

Identificación del producto
Marca: UGREEN
Referencia: 60156
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable USB-A a Lightning US199 1 m negro' AND description IS NOT DISTINCT FROM 'Conecta tus dispositivos Lightning.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-A a Lightning negro de 1 m y hasta 2,4 A.

Identificación del producto
Marca: UGREEN
Referencia: 60156
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 9a4bea4d-fe45-4da9-aeda-9543f01b5346'; END IF;
UPDATE public.products SET name='UGREEN Cable USB-C a DisplayPort', description='Conecta tu equipo a DisplayPort.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-C a DisplayPort 1.4; requiere DisplayPort Alt Mode o salida compatible.

Identificación del producto
Marca: UGREEN
Referencia: 25157
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='9ab3e4a3-5333-495b-81f7-5ffd285a741b'::uuid AND model IS NOT DISTINCT FROM '25157' AND ( (name IS NOT DISTINCT FROM 'CABLE C A DISPLAY PORT' AND description IS NOT DISTINCT FROM 'Conecta tu equipo a DisplayPort

Cable USB-C a DisplayPort 1.4; requiere DisplayPort Alt Mode o salida compatible.

Identificación del producto
Marca: UGREEN
Referencia: 25157
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'CABLE C A DISPLAY PORT' AND description IS NOT DISTINCT FROM 'Conecta tu equipo a DisplayPort

Cable USB-C a DisplayPort 1.4; requiere DisplayPort Alt Mode o salida compatible.

Identificación del producto
Marca: UGREEN
Referencia: 25157
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable USB-C a DisplayPort' AND description IS NOT DISTINCT FROM 'Conecta tu equipo a DisplayPort.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-C a DisplayPort 1.4; requiere DisplayPort Alt Mode o salida compatible.

Identificación del producto
Marca: UGREEN
Referencia: 25157
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 9ab3e4a3-5333-495b-81f7-5ffd285a741b'; END IF;
UPDATE public.products SET name='UGREEN Extensión USB-A US103 USB 2.0', description='Amplía el alcance de tus conexiones.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Extensión USB-A macho a hembra de 2 m, USB 2.0 hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: US103
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='9e563c96-6f97-4e2c-9487-c9911d28f3fd'::uuid AND model IS NOT DISTINCT FROM 'US103' AND ( (name IS NOT DISTINCT FROM 'EXT USB 2.0 tipo A macho a tipo A hembra' AND description IS NOT DISTINCT FROM 'Amplía el alcance de tus conexiones

Extensión USB-A macho a hembra de 2 m, USB 2.0 hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: US103
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'EXT USB 2.0 tipo A macho a tipo A hembra' AND description IS NOT DISTINCT FROM 'Amplía el alcance de tus conexiones

Extensión USB-A macho a hembra de 2 m, USB 2.0 hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: US103
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Extensión USB-A US103 USB 2.0' AND description IS NOT DISTINCT FROM 'Amplía el alcance de tus conexiones.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Extensión USB-A macho a hembra de 2 m, USB 2.0 hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: US103
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: 9e563c96-6f97-4e2c-9487-c9911d28f3fd'; END IF;
UPDATE public.products SET name='UGREEN Carcasa SSD CM767', description='Almacenamiento externo para tus archivos.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
Carcasa SSD con USB-C 3.2 Gen 2 y capacidad anunciada de hasta 8 TB.

Identificación del producto
Marca: UGREEN
Referencia: CM767
Categoría: VARIOS

Compatibilidad y uso
Comprueba las interfaces y dimensiones requeridas antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='a03f8b59-11d1-4241-9c55-d27a77aa98a4'::uuid AND model IS NOT DISTINCT FROM 'CM767' AND ( (name IS NOT DISTINCT FROM 'Enclouser para ssd' AND description IS NOT DISTINCT FROM 'Almacenamiento externo para tus archivos

Carcasa SSD con USB-C 3.2 Gen 2 y capacidad anunciada de hasta 8 TB.

Identificación del producto
Marca: UGREEN
Referencia: CM767
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'Enclouser para ssd' AND description IS NOT DISTINCT FROM 'Almacenamiento externo para tus archivos

Carcasa SSD con USB-C 3.2 Gen 2 y capacidad anunciada de hasta 8 TB.

Identificación del producto
Marca: UGREEN
Referencia: CM767
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'UGREEN Carcasa SSD CM767' AND description IS NOT DISTINCT FROM 'Almacenamiento externo para tus archivos.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
Carcasa SSD con USB-C 3.2 Gen 2 y capacidad anunciada de hasta 8 TB.

Identificación del producto
Marca: UGREEN
Referencia: CM767
Categoría: VARIOS

Compatibilidad y uso
Comprueba las interfaces y dimensiones requeridas antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: a03f8b59-11d1-4241-9c55-d27a77aa98a4'; END IF;
UPDATE public.products SET name='ANKER Cable USB-C a USB-C 240 W 1 m', description='Carga potente con acabado biotrenzado.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Anker 543 USB-C a USB-C de 1 m y hasta 240 W.

Identificación del producto
Marca: ANKER
Referencia: A8060P21
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='a0fca570-3ed9-423a-8f6b-9b439b7bcf50'::uuid AND model IS NOT DISTINCT FROM 'A8060P21' AND ( (name IS NOT DISTINCT FROM 'Cable Anker Usb c - usb c 240w 1m' AND description IS NOT DISTINCT FROM 'Carga potente con acabado biotrenzado

Anker 543 USB-C a USB-C de 1 m y hasta 240 W.

Identificación del producto
Marca: ANKER
Referencia: A8060P21
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'Cable Anker Usb c - usb c 240w 1m' AND description IS NOT DISTINCT FROM 'Carga potente con acabado biotrenzado

Anker 543 USB-C a USB-C de 1 m y hasta 240 W.

Identificación del producto
Marca: ANKER
Referencia: A8060P21
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'ANKER Cable USB-C a USB-C 240 W 1 m' AND description IS NOT DISTINCT FROM 'Carga potente con acabado biotrenzado.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Anker 543 USB-C a USB-C de 1 m y hasta 240 W.

Identificación del producto
Marca: ANKER
Referencia: A8060P21
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: a0fca570-3ed9-423a-8f6b-9b439b7bcf50'; END IF;
UPDATE public.products SET name='UGREEN Cable USB-C US334 acodado 1 m', description='Conector en L para mayor comodidad.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-C de 1 m, hasta 100 W y 5 A según la ficha.

Identificación del producto
Marca: UGREEN
Referencia: 1m
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='a4243bfb-928a-4b21-b206-9a1267fbb03e'::uuid AND model IS NOT DISTINCT FROM '1m' AND ( (name IS NOT DISTINCT FROM 'Ugreen Us334-5a-1m Usb Tipo C Usb TIPO L' AND description IS NOT DISTINCT FROM 'Conector en L para mayor comodidad

Cable USB-C de 1 m, hasta 100 W y 5 A según la ficha.

Identificación del producto
Marca: UGREEN
Referencia: 1m
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'Ugreen Us334-5a-1m Usb Tipo C Usb TIPO L' AND description IS NOT DISTINCT FROM 'Conector en L para mayor comodidad

Cable USB-C de 1 m, hasta 100 W y 5 A según la ficha.

Identificación del producto
Marca: UGREEN
Referencia: 1m
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable USB-C US334 acodado 1 m' AND description IS NOT DISTINCT FROM 'Conector en L para mayor comodidad.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-C de 1 m, hasta 100 W y 5 A según la ficha.

Identificación del producto
Marca: UGREEN
Referencia: 1m
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: a4243bfb-928a-4b21-b206-9a1267fbb03e'; END IF;
UPDATE public.products SET name='ANKER Nano 45 W con pantalla negro', description='Control de carga en color negro.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Anker Nano de hasta 45 W con pantalla inteligente.

Identificación del producto
Marca: ANKER
Referencia: 45w Oscuro
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='a8a213c9-0d8f-499c-af41-a4a80de129f3'::uuid AND model IS NOT DISTINCT FROM '45w Oscuro' AND ( (name IS NOT DISTINCT FROM 'Cargador anker nano 45w con pantalla negro' AND description IS NOT DISTINCT FROM 'Control de carga en color negro

Anker Nano de hasta 45 W con pantalla inteligente.

Identificación del producto
Marca: ANKER
Referencia: 45w Oscuro
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Cargador anker nano 45w con pantalla negro' AND description IS NOT DISTINCT FROM 'Control de carga en color negro

Anker Nano de hasta 45 W con pantalla inteligente.

Identificación del producto
Marca: ANKER
Referencia: 45w Oscuro
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'ANKER Nano 45 W con pantalla negro' AND description IS NOT DISTINCT FROM 'Control de carga en color negro.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Anker Nano de hasta 45 W con pantalla inteligente.

Identificación del producto
Marca: ANKER
Referencia: 45w Oscuro
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: a8a213c9-0d8f-499c-af41-a4a80de129f3'; END IF;
UPDATE public.products SET name='UGREEN Audífonos Dots WS220 negros', description='Audio inalámbrico DOTS.

Integra el audio en tu rutina de entretenimiento o trabajo.

Especificaciones técnicas
Audífonos Bluetooth WS220 negros; consulta autonomía y funciones exactas.

Identificación del producto
Marca: UGREEN
Referencia: 75628
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='a93274ca-e3de-44be-bfe3-e1053efcf79a'::uuid AND model IS NOT DISTINCT FROM '75628' AND ( (name IS NOT DISTINCT FROM 'AUDIFONOS BLUETOOTH DOTS WS220 75628 NEGRO UGREEN' AND description IS NOT DISTINCT FROM 'Audio inalámbrico DOTS

Audífonos Bluetooth WS220 negros; consulta autonomía y funciones exactas.

Identificación del producto
Marca: UGREEN
Referencia: 75628
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.') OR  (name IS NOT DISTINCT FROM 'AUDIFONOS BLUETOOTH DOTS WS220 75628 NEGRO UGREEN' AND description IS NOT DISTINCT FROM 'Audio inalámbrico DOTS

Audífonos Bluetooth WS220 negros; consulta autonomía y funciones exactas.

Identificación del producto
Marca: UGREEN
Referencia: 75628
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.') OR  (name IS NOT DISTINCT FROM 'UGREEN Audífonos Dots WS220 negros' AND description IS NOT DISTINCT FROM 'Audio inalámbrico DOTS.

Integra el audio en tu rutina de entretenimiento o trabajo.

Especificaciones técnicas
Audífonos Bluetooth WS220 negros; consulta autonomía y funciones exactas.

Identificación del producto
Marca: UGREEN
Referencia: 75628
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: a93274ca-e3de-44be-bfe3-e1053efcf79a'; END IF;
UPDATE public.products SET name='UGREEN Adaptador de audio USB-C a 3,5 mm con DAC', description='Recupera la conexión de audio auxiliar.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Adaptador USB-C a 3,5 mm con DAC; comprueba compatibilidad de audio y micrófono.

Identificación del producto
Marca: UGREEN
Referencia: 20194
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='af0b303f-910c-4619-b809-7d983a8f685b'::uuid AND model IS NOT DISTINCT FROM '20194' AND ( (name IS NOT DISTINCT FROM 'Ugreen Adaptador De Audio Usb-c 3.5mm Auxiliar Micrófono Dac' AND description IS NOT DISTINCT FROM 'Recupera la conexión de audio auxiliar

Adaptador USB-C a 3,5 mm con DAC; comprueba compatibilidad de audio y micrófono.

Identificación del producto
Marca: UGREEN
Referencia: 20194
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'Ugreen Adaptador De Audio Usb-c 3.5mm Auxiliar Micrófono Dac' AND description IS NOT DISTINCT FROM 'Recupera la conexión de audio auxiliar

Adaptador USB-C a 3,5 mm con DAC; comprueba compatibilidad de audio y micrófono.

Identificación del producto
Marca: UGREEN
Referencia: 20194
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'UGREEN Adaptador de audio USB-C a 3,5 mm con DAC' AND description IS NOT DISTINCT FROM 'Recupera la conexión de audio auxiliar.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Adaptador USB-C a 3,5 mm con DAC; comprueba compatibilidad de audio y micrófono.

Identificación del producto
Marca: UGREEN
Referencia: 20194
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: af0b303f-910c-4619-b809-7d983a8f685b'; END IF;
UPDATE public.products SET name='UGREEN Adaptador Mini DisplayPort a HDMI y VGA MD115', description='Conecta pantallas de distintas generaciones.

Complementa tu estación de trabajo con una solución dedicada.

Especificaciones técnicas
Adaptador Mini DisplayPort a HDMI y VGA; confirma resolución y uso simultáneo.

Identificación del producto
Marca: UGREEN
Referencia: MD115
Categoría: PERIFÉRICOS

Compatibilidad y uso
Comprueba el sistema operativo, la conexión y las funciones admitidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='b2cedaad-aa17-43e3-9667-2ead7af3ed23'::uuid AND model IS NOT DISTINCT FROM 'MD115' AND ( (name IS NOT DISTINCT FROM 'Convertidor Mini Display Port A Hdmi Y Vga' AND description IS NOT DISTINCT FROM 'Conecta pantallas de distintas generaciones

Adaptador Mini DisplayPort a HDMI y VGA; confirma resolución y uso simultáneo.

Identificación del producto
Marca: UGREEN
Referencia: MD115
Categoría: PERIFÉRICOS') OR  (name IS NOT DISTINCT FROM 'Convertidor Mini Display Port A Hdmi Y Vga' AND description IS NOT DISTINCT FROM 'Conecta pantallas de distintas generaciones

Adaptador Mini DisplayPort a HDMI y VGA; confirma resolución y uso simultáneo.

Identificación del producto
Marca: UGREEN
Referencia: MD115
Categoría: PERIFÉRICOS') OR  (name IS NOT DISTINCT FROM 'UGREEN Adaptador Mini DisplayPort a HDMI y VGA MD115' AND description IS NOT DISTINCT FROM 'Conecta pantallas de distintas generaciones.

Complementa tu estación de trabajo con una solución dedicada.

Especificaciones técnicas
Adaptador Mini DisplayPort a HDMI y VGA; confirma resolución y uso simultáneo.

Identificación del producto
Marca: UGREEN
Referencia: MD115
Categoría: PERIFÉRICOS

Compatibilidad y uso
Comprueba el sistema operativo, la conexión y las funciones admitidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: b2cedaad-aa17-43e3-9667-2ead7af3ed23'; END IF;
UPDATE public.products SET name='ANKER Cable 322 trenzado A81F6H21', description='Un cable resistente para el día a día.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Anker 322 de 1,8 m con nailon trenzado; confirma conectores de esta variante.

Identificación del producto
Marca: ANKER
Referencia: A81F6H21
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='b427cf96-4c75-4201-962c-727b23b80dba'::uuid AND model IS NOT DISTINCT FROM 'A81F6H21' AND ( (name IS NOT DISTINCT FROM 'ANKER 322' AND description IS NOT DISTINCT FROM 'Un cable resistente para el día a día

Anker 322 de 1,8 m con nailon trenzado; confirma conectores de esta variante.

Identificación del producto
Marca: ANKER
Referencia: A81F6H21
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'ANKER 322' AND description IS NOT DISTINCT FROM 'Un cable resistente para el día a día

Anker 322 de 1,8 m con nailon trenzado; confirma conectores de esta variante.

Identificación del producto
Marca: ANKER
Referencia: A81F6H21
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'ANKER Cable 322 trenzado A81F6H21' AND description IS NOT DISTINCT FROM 'Un cable resistente para el día a día.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Anker 322 de 1,8 m con nailon trenzado; confirma conectores de esta variante.

Identificación del producto
Marca: ANKER
Referencia: A81F6H21
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: b427cf96-4c75-4201-962c-727b23b80dba'; END IF;
UPDATE public.products SET name='UGREEN Cable USB-C a USB-C US286 60 W', description='Carga y datos en dos metros.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
USB-C a USB-C de 60 W, 3 A, USB 2.0 hasta 480 Mbps y cubierta PVC.

Identificación del producto
Marca: UGREEN
Referencia: US286
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='b6c24ea5-56b5-466b-961b-7101523e3f26'::uuid AND model IS NOT DISTINCT FROM 'US286' AND ( (name IS NOT DISTINCT FROM 'Cable USB-C a USB-C 60W PVC' AND description IS NOT DISTINCT FROM 'Carga y datos en dos metros

USB-C a USB-C de 60 W, 3 A, USB 2.0 hasta 480 Mbps y cubierta PVC.

Identificación del producto
Marca: UGREEN
Referencia: US286
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'Cable USB-C a USB-C 60W PVC' AND description IS NOT DISTINCT FROM 'Carga y datos en dos metros

USB-C a USB-C de 60 W, 3 A, USB 2.0 hasta 480 Mbps y cubierta PVC.

Identificación del producto
Marca: UGREEN
Referencia: US286
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable USB-C a USB-C US286 60 W' AND description IS NOT DISTINCT FROM 'Carga y datos en dos metros.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
USB-C a USB-C de 60 W, 3 A, USB 2.0 hasta 480 Mbps y cubierta PVC.

Identificación del producto
Marca: UGREEN
Referencia: US286
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: b6c24ea5-56b5-466b-961b-7101523e3f26'; END IF;
UPDATE public.products SET name='ANKER Nano A2692 45 W', description='Carga rápida en formato compacto.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Anker Nano USB-C de 45 W con Power Delivery.

Identificación del producto
Marca: ANKER
Referencia: A2692
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='b7231988-e8d4-4b89-bca9-05159f4e839f'::uuid AND model IS NOT DISTINCT FROM 'A2692' AND ( (name IS NOT DISTINCT FROM 'Cargador anker nano 45w normal' AND description IS NOT DISTINCT FROM 'Carga rápida en formato compacto

Anker Nano USB-C de 45 W con Power Delivery.

Identificación del producto
Marca: ANKER
Referencia: A2692
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Cargador anker nano 45w normal' AND description IS NOT DISTINCT FROM 'Carga rápida en formato compacto

Anker Nano USB-C de 45 W con Power Delivery.

Identificación del producto
Marca: ANKER
Referencia: A2692
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'ANKER Nano A2692 45 W' AND description IS NOT DISTINCT FROM 'Carga rápida en formato compacto.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Anker Nano USB-C de 45 W con Power Delivery.

Identificación del producto
Marca: ANKER
Referencia: A2692
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: b7231988-e8d4-4b89-bca9-05159f4e839f'; END IF;
UPDATE public.products SET name='UGREEN Cable de red Cat 6 NW102 2 m azul', description='Conecta tus equipos a la red.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
Cable LAN Cat 6 U/UTP azul de 2 m.

Identificación del producto
Marca: UGREEN
Referencia: 11202
Categoría: VARIOS

Compatibilidad y uso
Comprueba las interfaces y dimensiones requeridas antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='b8932e6c-a67d-4469-90a3-fbbbdc53c5e8'::uuid AND model IS NOT DISTINCT FROM '11202' AND ( (name IS NOT DISTINCT FROM 'CABLE DE RED CAT 6 U UTP LAN 2m NW102 11202 AZUL UGREEN' AND description IS NOT DISTINCT FROM 'Conecta tus equipos a la red

Cable LAN Cat 6 U/UTP azul de 2 m.

Identificación del producto
Marca: UGREEN
Referencia: 11202
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'CABLE DE RED CAT 6 U UTP LAN 2m NW102 11202 AZUL UGREEN' AND description IS NOT DISTINCT FROM 'Conecta tus equipos a la red

Cable LAN Cat 6 U/UTP azul de 2 m.

Identificación del producto
Marca: UGREEN
Referencia: 11202
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable de red Cat 6 NW102 2 m azul' AND description IS NOT DISTINCT FROM 'Conecta tus equipos a la red.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
Cable LAN Cat 6 U/UTP azul de 2 m.

Identificación del producto
Marca: UGREEN
Referencia: 11202
Categoría: VARIOS

Compatibilidad y uso
Comprueba las interfaces y dimensiones requeridas antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: b8932e6c-a67d-4469-90a3-fbbbdc53c5e8'; END IF;
UPDATE public.products SET name='DJI Mic Mini adaptador Lightning', description='Conecta el receptor Mic Mini a un dispositivo Apple con puerto Lightning para grabar audio.

Una opción para preparar tus grabaciones y comunicaciones.

Especificaciones técnicas
Conector Lightning; peso aproximado 2 g.

Identificación del producto
Marca: DJI
Referencia: ADAPTADOR
Categoría: MICRÓFONOS

Compatibilidad y uso
Receptor DJI Mic Mini y dispositivos Lightning compatibles, incluidos iPhone 14 y anteriores. No compatible con DJI Mic ni DJI Mic 2.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='be6bc73d-3036-4bdb-9511-54f9bf030b2c'::uuid AND model IS NOT DISTINCT FROM 'ADAPTADOR' AND ( (name IS NOT DISTINCT FROM 'DJI Mic Mini Adaptador para Teléfono Móvil (Lightning)' AND description IS NOT DISTINCT FROM 'Conecta DJI Mic Mini a Lightning

Adaptador para el receptor DJI Mic Mini y equipos Apple con Lightning; no compatible con DJI Mic ni Mic 2.

Identificación del producto
Marca: DJI
Referencia: ADAPTADOR
Categoría: MICRÓFONOS') OR  (name IS NOT DISTINCT FROM 'DJI Mic Mini – Adaptador Lightning para teléfono' AND description IS NOT DISTINCT FROM 'Conecta el receptor Mic Mini a un dispositivo Apple con puerto Lightning para grabar audio.

Especificaciones técnicas
Conector Lightning; peso aproximado 2 g.

Compatibilidad y uso
Receptor DJI Mic Mini y dispositivos Lightning compatibles, incluidos iPhone 14 y anteriores. No compatible con DJI Mic ni DJI Mic 2.

Contenido del paquete
Un adaptador Lightning; receptor no incluido.') OR  (name IS NOT DISTINCT FROM 'DJI Mic Mini adaptador Lightning' AND description IS NOT DISTINCT FROM 'Conecta el receptor Mic Mini a un dispositivo Apple con puerto Lightning para grabar audio.

Una opción para preparar tus grabaciones y comunicaciones.

Especificaciones técnicas
Conector Lightning; peso aproximado 2 g.

Identificación del producto
Marca: DJI
Referencia: ADAPTADOR
Categoría: MICRÓFONOS

Compatibilidad y uso
Receptor DJI Mic Mini y dispositivos Lightning compatibles, incluidos iPhone 14 y anteriores. No compatible con DJI Mic ni DJI Mic 2.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: be6bc73d-3036-4bdb-9511-54f9bf030b2c'; END IF;
UPDATE public.products SET name='UGREEN Cargador CD319 30 W', description='Carga diaria con tecnología GaN.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Cargador UGREEN USB-C de 30 W.

Identificación del producto
Marca: UGREEN
Referencia: CD319
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='bf0f4744-58ba-49c9-9b11-be60a252a246'::uuid AND model IS NOT DISTINCT FROM 'CD319' AND ( (name IS NOT DISTINCT FROM 'Cargador de 30W' AND description IS NOT DISTINCT FROM 'Carga diaria con tecnología GaN

Cargador UGREEN USB-C de 30 W.

Identificación del producto
Marca: UGREEN
Referencia: CD319
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Cargador de 30W' AND description IS NOT DISTINCT FROM 'Carga diaria con tecnología GaN

Cargador UGREEN USB-C de 30 W.

Identificación del producto
Marca: UGREEN
Referencia: CD319
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador CD319 30 W' AND description IS NOT DISTINCT FROM 'Carga diaria con tecnología GaN.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Cargador UGREEN USB-C de 30 W.

Identificación del producto
Marca: UGREEN
Referencia: CD319
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: bf0f4744-58ba-49c9-9b11-be60a252a246'; END IF;
UPDATE public.products SET name='DJI Mic Mini micrófono inalámbrico', description='Audio inalámbrico para entrevistas y creación de contenido.

Una opción para preparar tus grabaciones y comunicaciones.

Especificaciones técnicas
Transmisores de aproximadamente 10 g, captación omnidireccional, reducción de ruido en dos niveles y limitación automática. Alcance anunciado hasta 400 m en condiciones de prueba; autonomía conjunta hasta 48 horas con estuche bajo condiciones del fabricante.

Identificación del producto
Marca: DJI
Referencia: MIC MINI
Categoría: MICRÓFONOS

Compatibilidad y uso
Conexión mediante receptor a equipos compatibles; verifica el adaptador requerido por tu teléfono o cámara.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='c6a5fb2f-0ee9-4f6c-85bc-82e5e6552038'::uuid AND model IS NOT DISTINCT FROM 'MIC MINI' AND ( (name IS NOT DISTINCT FROM 'MICRÓFONOS DJI MIC MINI' AND description IS NOT DISTINCT FROM 'Audio inalámbrico para tus contenidos

DJI Mic Mini con dos transmisores, receptor y estuche de carga; reducción de ruido y limitación según la ficha.

Identificación del producto
Marca: DJI
Referencia: MIC MINI
Categoría: MICRÓFONOS') OR  (name IS NOT DISTINCT FROM 'DJI Mic Mini – Kit inalámbrico de 2 transmisores y receptor' AND description IS NOT DISTINCT FROM 'Audio inalámbrico para entrevistas y creación de contenido.

Especificaciones técnicas
Transmisores de aproximadamente 10 g, captación omnidireccional, reducción de ruido en dos niveles y limitación automática. Alcance anunciado hasta 400 m en condiciones de prueba; autonomía conjunta hasta 48 horas con estuche bajo condiciones del fabricante.

Compatibilidad y uso
Conexión mediante receptor a equipos compatibles; verifica el adaptador requerido por tu teléfono o cámara.

Contenido del paquete
Dos transmisores, receptor y estuche de carga según el registro de JIMPORT. Confirma los accesorios adicionales antes de comprar.') OR  (name IS NOT DISTINCT FROM 'DJI Mic Mini micrófono inalámbrico' AND description IS NOT DISTINCT FROM 'Audio inalámbrico para entrevistas y creación de contenido.

Una opción para preparar tus grabaciones y comunicaciones.

Especificaciones técnicas
Transmisores de aproximadamente 10 g, captación omnidireccional, reducción de ruido en dos niveles y limitación automática. Alcance anunciado hasta 400 m en condiciones de prueba; autonomía conjunta hasta 48 horas con estuche bajo condiciones del fabricante.

Identificación del producto
Marca: DJI
Referencia: MIC MINI
Categoría: MICRÓFONOS

Compatibilidad y uso
Conexión mediante receptor a equipos compatibles; verifica el adaptador requerido por tu teléfono o cámara.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: c6a5fb2f-0ee9-4f6c-85bc-82e5e6552038'; END IF;
UPDATE public.products SET name='UGREEN Power Bank Nexode PB727 10.000 mAh 55 W', description='Energía para acompañarte.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
Nexode de 10.000 mAh, hasta 55 W, cable USB-C integrado, pantalla digital y 37 Wh.

Identificación del producto
Marca: UGREEN
Referencia: 75701B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='c76b9747-5434-47c8-91b9-4a365a603c84'::uuid AND model IS NOT DISTINCT FROM '75701B' AND ( (name IS NOT DISTINCT FROM 'Power Bank Nexode de 10.000 mAh • Potencia máxima de 55W PB727' AND description IS NOT DISTINCT FROM 'Energía para acompañarte

Nexode de 10.000 mAh, hasta 55 W, cable USB-C integrado, pantalla digital y 37 Wh.

Identificación del producto
Marca: UGREEN
Referencia: 75701B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'Power Bank Nexode de 10.000 mAh • Potencia máxima de 55W PB727' AND description IS NOT DISTINCT FROM 'Energía para acompañarte

Nexode de 10.000 mAh, hasta 55 W, cable USB-C integrado, pantalla digital y 37 Wh.

Identificación del producto
Marca: UGREEN
Referencia: 75701B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'UGREEN Power Bank Nexode PB727 10.000 mAh 55 W' AND description IS NOT DISTINCT FROM 'Energía para acompañarte.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
Nexode de 10.000 mAh, hasta 55 W, cable USB-C integrado, pantalla digital y 37 Wh.

Identificación del producto
Marca: UGREEN
Referencia: 75701B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: c76b9747-5434-47c8-91b9-4a365a603c84'; END IF;
UPDATE public.products SET name='ANKER Cable 322 USB-C a Lightning trenzado', description='Carga y sincronización para Lightning.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-C a Lightning trenzado. No compatible directamente con el puerto USB-C de iPhone 15 y posteriores.

Identificación del producto
Marca: ANKER
Referencia: 322
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='cc66d816-e971-4413-ae9b-b66601ad6a6a'::uuid AND model IS NOT DISTINCT FROM '322' AND ( (name IS NOT DISTINCT FROM 'Anker Cable 322 USB-C a Lightning trenzado con certificación MFi para iPhone 15, 14, 13, 12, 11, iPad, AirPods' AND description IS NOT DISTINCT FROM 'Carga y sincronización para Lightning

Anker 322 USB-C a Lightning trenzado de 6 pies con certificación MFi indicada; no es para iPhone 15 con USB-C.

Identificación del producto
Marca: ANKER
Referencia: 322
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'Anker Cable 322 USB-C a Lightning trenzado con certificación MFi para iPhone 15, 14, 13, 12, 11, iPad, AirPods' AND description IS NOT DISTINCT FROM 'Carga y sincronización para Lightning

Anker 322 USB-C a Lightning trenzado de 6 pies con certificación MFi indicada; no es para iPhone 15 con USB-C.

Identificación del producto
Marca: ANKER
Referencia: 322
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'ANKER Cable 322 USB-C a Lightning trenzado' AND description IS NOT DISTINCT FROM 'Carga y sincronización para Lightning.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-C a Lightning trenzado. No compatible directamente con el puerto USB-C de iPhone 15 y posteriores.

Identificación del producto
Marca: ANKER
Referencia: 322
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: cc66d816-e971-4413-ae9b-b66601ad6a6a'; END IF;
UPDATE public.products SET name='UGREEN Cargador Nexode Pro X614 45 W con cable retráctil', description='Carga sin llevar un cable separado.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Nexode Pro de 45 W con cable USB-C retráctil.

Identificación del producto
Marca: UGREEN
Referencia: 65821
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='ccd279a5-5ea6-4162-bf80-68cd02283880'::uuid AND model IS NOT DISTINCT FROM '65821' AND ( (name IS NOT DISTINCT FROM 'CARGADOR RAPIDO NEXODE PRO X614 65821 45W CON CABLE RETRÁCTIL TIPO C UGREEN' AND description IS NOT DISTINCT FROM 'Carga sin llevar un cable separado

Nexode Pro de 45 W con cable USB-C retráctil.

Identificación del producto
Marca: UGREEN
Referencia: 65821
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'CARGADOR RAPIDO NEXODE PRO X614 65821 45W CON CABLE RETRÁCTIL TIPO C UGREEN' AND description IS NOT DISTINCT FROM 'Carga sin llevar un cable separado

Nexode Pro de 45 W con cable USB-C retráctil.

Identificación del producto
Marca: UGREEN
Referencia: 65821
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador Nexode Pro X614 45 W con cable retráctil' AND description IS NOT DISTINCT FROM 'Carga sin llevar un cable separado.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Nexode Pro de 45 W con cable USB-C retráctil.

Identificación del producto
Marca: UGREEN
Referencia: 65821
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: ccd279a5-5ea6-4162-bf80-68cd02283880'; END IF;
UPDATE public.products SET name='UGREEN Cable USB-C USB4 240 W', description='Un cable para datos, vídeo y energía.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
USB-C USB4 Gen4 con hasta 80 Gbps y 240 W anunciados; vídeo sujeto al equipo y pantalla.

Identificación del producto
Marca: UGREEN
Referencia: 65383
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='ce287cb5-1776-4de1-866c-28f627f91d34'::uuid AND model IS NOT DISTINCT FROM '65383' AND ( (name IS NOT DISTINCT FROM 'Cable UGREEN USB-C Gen4 240W (80 Gbps, USB 4.0, 16K/8K 60Hz)' AND description IS NOT DISTINCT FROM 'Un cable para datos, vídeo y energía

USB-C USB4 Gen4 con hasta 80 Gbps y 240 W anunciados; vídeo sujeto al equipo y pantalla.

Identificación del producto
Marca: UGREEN
Referencia: 65383
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'Cable UGREEN USB-C Gen4 240W (80 Gbps, USB 4.0, 16K/8K 60Hz)' AND description IS NOT DISTINCT FROM 'Un cable para datos, vídeo y energía

USB-C USB4 Gen4 con hasta 80 Gbps y 240 W anunciados; vídeo sujeto al equipo y pantalla.

Identificación del producto
Marca: UGREEN
Referencia: 65383
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable USB-C USB4 240 W' AND description IS NOT DISTINCT FROM 'Un cable para datos, vídeo y energía.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
USB-C USB4 Gen4 con hasta 80 Gbps y 240 W anunciados; vídeo sujeto al equipo y pantalla.

Identificación del producto
Marca: UGREEN
Referencia: 65383
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: ce287cb5-1776-4de1-866c-28f627f91d34'; END IF;
UPDATE public.products SET name='UGREEN Hub CM219 cuatro puertos USB 3.0', description='Más puertos para tus accesorios.

Centraliza conexiones y reduce la necesidad de intercambiar accesorios constantemente.

Especificaciones técnicas
Hub CM219 de cuatro puertos USB 3.0.

Identificación del producto
Marca: UGREEN
Referencia: 50985
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='d5ddb682-7df8-4661-8570-f159e6068624'::uuid AND model IS NOT DISTINCT FROM '50985' AND ( (name IS NOT DISTINCT FROM 'HUB 4 PUERTOS USB CM219 50985 3.0 UGREEN' AND description IS NOT DISTINCT FROM 'Más puertos para tus accesorios

Hub CM219 de cuatro puertos USB 3.0.

Identificación del producto
Marca: UGREEN
Referencia: 50985
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.') OR  (name IS NOT DISTINCT FROM 'HUB 4 PUERTOS USB CM219 50985 3.0 UGREEN' AND description IS NOT DISTINCT FROM 'Más puertos para tus accesorios

Hub CM219 de cuatro puertos USB 3.0.

Identificación del producto
Marca: UGREEN
Referencia: 50985
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Hub CM219 cuatro puertos USB 3.0' AND description IS NOT DISTINCT FROM 'Más puertos para tus accesorios.

Centraliza conexiones y reduce la necesidad de intercambiar accesorios constantemente.

Especificaciones técnicas
Hub CM219 de cuatro puertos USB 3.0.

Identificación del producto
Marca: UGREEN
Referencia: 50985
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: d5ddb682-7df8-4661-8570-f159e6068624'; END IF;
UPDATE public.products SET name='UGREEN Power Bank MagFlow PB775 20.000 mAh 25 W', description='Energía magnética de alta capacidad.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
MagFlow de 20.000 mAh con carga inalámbrica Qi2 de hasta 25 W anunciada.

Identificación del producto
Marca: UGREEN
Referencia: PB775
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='d67569f7-899d-4bd9-9831-55e7e5f1bf77'::uuid AND model IS NOT DISTINCT FROM 'PB775' AND ( (name IS NOT DISTINCT FROM 'POWER BANK UGREEN MagFlow de 20000 mAh y 25 W' AND description IS NOT DISTINCT FROM 'Energía magnética de alta capacidad

MagFlow de 20.000 mAh con carga inalámbrica Qi2 de hasta 25 W anunciada.

Identificación del producto
Marca: UGREEN
Referencia: PB775
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'POWER BANK UGREEN MagFlow de 20000 mAh y 25 W' AND description IS NOT DISTINCT FROM 'Energía magnética de alta capacidad

MagFlow de 20.000 mAh con carga inalámbrica Qi2 de hasta 25 W anunciada.

Identificación del producto
Marca: UGREEN
Referencia: PB775
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'UGREEN Power Bank MagFlow PB775 20.000 mAh 25 W' AND description IS NOT DISTINCT FROM 'Energía magnética de alta capacidad.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
MagFlow de 20.000 mAh con carga inalámbrica Qi2 de hasta 25 W anunciada.

Identificación del producto
Marca: UGREEN
Referencia: PB775
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: d67569f7-899d-4bd9-9831-55e7e5f1bf77'; END IF;
UPDATE public.products SET name='UGREEN Audífonos HiTune S3 WS209 negros', description='Escucha con diseño abierto.

Integra el audio en tu rutina de entretenimiento o trabajo.

Especificaciones técnicas
HiTune S3 negros con hasta 30 h anunciadas, controles táctiles e IPX5.

Identificación del producto
Marca: UGREEN
Referencia: 45785
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='d85a046d-b907-44cd-96c6-c71d95bfb480'::uuid AND model IS NOT DISTINCT FROM '45785' AND ( (name IS NOT DISTINCT FROM 'AUDIFONOS BLUETOOTH HITUNE S3 WS209 45785 NEGRO UGREEN' AND description IS NOT DISTINCT FROM 'Escucha con diseño abierto

HiTune S3 negros con hasta 30 h anunciadas, controles táctiles e IPX5.

Identificación del producto
Marca: UGREEN
Referencia: 45785
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.') OR  (name IS NOT DISTINCT FROM 'AUDIFONOS BLUETOOTH HITUNE S3 WS209 45785 NEGRO UGREEN' AND description IS NOT DISTINCT FROM 'Escucha con diseño abierto

HiTune S3 negros con hasta 30 h anunciadas, controles táctiles e IPX5.

Identificación del producto
Marca: UGREEN
Referencia: 45785
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.') OR  (name IS NOT DISTINCT FROM 'UGREEN Audífonos HiTune S3 WS209 negros' AND description IS NOT DISTINCT FROM 'Escucha con diseño abierto.

Integra el audio en tu rutina de entretenimiento o trabajo.

Especificaciones técnicas
HiTune S3 negros con hasta 30 h anunciadas, controles táctiles e IPX5.

Identificación del producto
Marca: UGREEN
Referencia: 45785
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: d85a046d-b907-44cd-96c6-c71d95bfb480'; END IF;
UPDATE public.products SET name='UGREEN Cargador UNO Robot X688 100 W negro', description='Potencia con personalidad.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
UNO Robot de 100 W, GaN, tres USB-C y un USB-A.

Identificación del producto
Marca: UGREEN
Referencia: 45514B
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='d989d7ea-6bda-44fd-8b1b-ca6dbae890e6'::uuid AND model IS NOT DISTINCT FROM '45514B' AND ( (name IS NOT DISTINCT FROM 'Cargador Uno de 100W Robot negro X688' AND description IS NOT DISTINCT FROM 'Potencia con personalidad

UNO Robot de 100 W, GaN, tres USB-C y un USB-A.

Identificación del producto
Marca: UGREEN
Referencia: 45514B
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Cargador Uno de 100W Robot negro X688' AND description IS NOT DISTINCT FROM 'Potencia con personalidad

UNO Robot de 100 W, GaN, tres USB-C y un USB-A.

Identificación del producto
Marca: UGREEN
Referencia: 45514B
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador UNO Robot X688 100 W negro' AND description IS NOT DISTINCT FROM 'Potencia con personalidad.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
UNO Robot de 100 W, GaN, tres USB-C y un USB-A.

Identificación del producto
Marca: UGREEN
Referencia: 45514B
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: d989d7ea-6bda-44fd-8b1b-ca6dbae890e6'; END IF;
UPDATE public.products SET name='UGREEN Adaptador de audio USB CM129 15 cm', description='Añade una conexión de audio externa.

Integra el audio en tu rutina de entretenimiento o trabajo.

Especificaciones técnicas
Adaptador de audio USB con cable de 15 cm; confirma conectores y sistema compatible.

Identificación del producto
Marca: UGREEN
Referencia: CM129
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='da69399b-1e98-4a42-854b-2151367993f9'::uuid AND model IS NOT DISTINCT FROM 'CM129' AND ( (name IS NOT DISTINCT FROM 'Ugreen usb externo de audio 15cm' AND description IS NOT DISTINCT FROM 'Añade una conexión de audio externa

Adaptador de audio USB con cable de 15 cm; confirma conectores y sistema compatible.

Identificación del producto
Marca: UGREEN
Referencia: CM129
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.') OR  (name IS NOT DISTINCT FROM 'Ugreen usb externo de audio 15cm' AND description IS NOT DISTINCT FROM 'Añade una conexión de audio externa

Adaptador de audio USB con cable de 15 cm; confirma conectores y sistema compatible.

Identificación del producto
Marca: UGREEN
Referencia: CM129
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.') OR  (name IS NOT DISTINCT FROM 'UGREEN Adaptador de audio USB CM129 15 cm' AND description IS NOT DISTINCT FROM 'Añade una conexión de audio externa.

Integra el audio en tu rutina de entretenimiento o trabajo.

Especificaciones técnicas
Adaptador de audio USB con cable de 15 cm; confirma conectores y sistema compatible.

Identificación del producto
Marca: UGREEN
Referencia: CM129
Categoría: AUDIO

Compatibilidad y uso
Comprueba la compatibilidad de conexión y las funciones disponibles en tu dispositivo.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: da69399b-1e98-4a42-854b-2151367993f9'; END IF;
UPDATE public.products SET name='UGREEN Cable USB-C a Lightning US304', description='Carga para equipos con Lightning.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-C a Lightning US304; potencia sujeta al dispositivo y cargador.

Identificación del producto
Marca: UGREEN
Referencia: 60759
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='daf924b8-38b0-4221-a353-f11a51a21c78'::uuid AND model IS NOT DISTINCT FROM '60759' AND ( (name IS NOT DISTINCT FROM 'Cable de C a Lightning 20w us304' AND description IS NOT DISTINCT FROM 'Carga para equipos con Lightning

Cable USB-C a Lightning US304; potencia sujeta al dispositivo y cargador.

Identificación del producto
Marca: UGREEN
Referencia: 60759
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'Cable de C a Lightning 20w us304' AND description IS NOT DISTINCT FROM 'Carga para equipos con Lightning

Cable USB-C a Lightning US304; potencia sujeta al dispositivo y cargador.

Identificación del producto
Marca: UGREEN
Referencia: 60759
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable USB-C a Lightning US304' AND description IS NOT DISTINCT FROM 'Carga para equipos con Lightning.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable USB-C a Lightning US304; potencia sujeta al dispositivo y cargador.

Identificación del producto
Marca: UGREEN
Referencia: 60759
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: daf924b8-38b0-4221-a353-f11a51a21c78'; END IF;
UPDATE public.products SET name='ANKER Nano 45 W con pantalla naranja', description='Control de carga en color naranja.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Anker Nano de 45 W con pantalla y reconocimiento de iPhone compatible según la ficha.

Identificación del producto
Marca: ANKER
Referencia: A121DGO1
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='dd87e2ac-5b54-4be1-a870-f539e59968d3'::uuid AND model IS NOT DISTINCT FROM 'A121DGO1' AND ( (name IS NOT DISTINCT FROM 'Cargador anker nano 45w con pantalla NARANJA' AND description IS NOT DISTINCT FROM 'Control de carga en color naranja

Anker Nano de 45 W con pantalla y reconocimiento de iPhone compatible según la ficha.

Identificación del producto
Marca: ANKER
Referencia: A121DGO1
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Cargador anker nano 45w con pantalla NARANJA' AND description IS NOT DISTINCT FROM 'Control de carga en color naranja

Anker Nano de 45 W con pantalla y reconocimiento de iPhone compatible según la ficha.

Identificación del producto
Marca: ANKER
Referencia: A121DGO1
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'ANKER Nano 45 W con pantalla naranja' AND description IS NOT DISTINCT FROM 'Control de carga en color naranja.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
Anker Nano de 45 W con pantalla y reconocimiento de iPhone compatible según la ficha.

Identificación del producto
Marca: ANKER
Referencia: A121DGO1
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: dd87e2ac-5b54-4be1-a870-f539e59968d3'; END IF;
UPDATE public.products SET name='UGREEN Power Bank magnética UNO PB572 10.000 mAh 20 W púrpura', description='Energía magnética en color púrpura.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
UNO PB572 de 10.000 mAh y potencia anunciada de 20 W.

Identificación del producto
Marca: UGREEN
Referencia: 45328
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='e0933a65-22e2-4e63-8209-ace3e6a47f20'::uuid AND model IS NOT DISTINCT FROM '45328' AND ( (name IS NOT DISTINCT FROM 'POWER BANK MAGNETICA UNO PB572 45328 20W 10000mAh PURPURA UGREEN' AND description IS NOT DISTINCT FROM 'Energía magnética en color púrpura

UNO PB572 de 10.000 mAh y potencia anunciada de 20 W.

Identificación del producto
Marca: UGREEN
Referencia: 45328
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'POWER BANK MAGNETICA UNO PB572 45328 20W 10000mAh PURPURA UGREEN' AND description IS NOT DISTINCT FROM 'Energía magnética en color púrpura

UNO PB572 de 10.000 mAh y potencia anunciada de 20 W.

Identificación del producto
Marca: UGREEN
Referencia: 45328
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'UGREEN Power Bank magnética UNO PB572 10.000 mAh 20 W púrpura' AND description IS NOT DISTINCT FROM 'Energía magnética en color púrpura.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
UNO PB572 de 10.000 mAh y potencia anunciada de 20 W.

Identificación del producto
Marca: UGREEN
Referencia: 45328
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: e0933a65-22e2-4e63-8209-ace3e6a47f20'; END IF;
UPDATE public.products SET name='UGREEN Rastreador ultradelgado CM915', description='Localiza tus objetos con facilidad.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Rastreador ultradelgado CM915 para iOS y Android según el registro; verifica la red compatible.

Identificación del producto
Marca: UGREEN
Referencia: 75644
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='e439b505-22e1-4ad8-bddf-98d7fd66a168'::uuid AND model IS NOT DISTINCT FROM '75644' AND ( (name IS NOT DISTINCT FROM 'BUSCADOR INTELIGENTE ULTRADELGADO PARA IOS Y ANDROID CM915 75644 UGREEN' AND description IS NOT DISTINCT FROM 'Localiza tus objetos con facilidad

Rastreador ultradelgado CM915 para iOS y Android según el registro; verifica la red compatible.

Identificación del producto
Marca: UGREEN
Referencia: 75644
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'BUSCADOR INTELIGENTE ULTRADELGADO PARA IOS Y ANDROID CM915 75644 UGREEN' AND description IS NOT DISTINCT FROM 'Localiza tus objetos con facilidad

Rastreador ultradelgado CM915 para iOS y Android según el registro; verifica la red compatible.

Identificación del producto
Marca: UGREEN
Referencia: 75644
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'UGREEN Rastreador ultradelgado CM915' AND description IS NOT DISTINCT FROM 'Localiza tus objetos con facilidad.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Rastreador ultradelgado CM915 para iOS y Android según el registro; verifica la red compatible.

Identificación del producto
Marca: UGREEN
Referencia: 75644
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: e439b505-22e1-4ad8-bddf-98d7fd66a168'; END IF;
UPDATE public.products SET name='UGREEN Micrófono de escritorio CM769', description='Tu voz en primer plano.

Una opción para preparar tus grabaciones y comunicaciones.

Especificaciones técnicas
Micrófono USB de escritorio con RGB, reducción ENC, DSP y botón táctil de silencio.

Identificación del producto
Marca: UGREEN
Referencia: 35629
Categoría: MICRÓFONOS

Compatibilidad y uso
Comprueba la entrada de audio, el receptor y los accesorios necesarios para tu equipo.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='eb8543f7-13dd-4bea-8b5b-0ddccd0fe5c8'::uuid AND model IS NOT DISTINCT FROM '35629' AND ( (name IS NOT DISTINCT FROM 'Micrófono de escritorio CM769' AND description IS NOT DISTINCT FROM 'Tu voz en primer plano

Micrófono USB de escritorio con RGB, reducción ENC, DSP y botón táctil de silencio.

Identificación del producto
Marca: UGREEN
Referencia: 35629
Categoría: MICRÓFONOS') OR  (name IS NOT DISTINCT FROM 'Micrófono de escritorio CM769' AND description IS NOT DISTINCT FROM 'Tu voz en primer plano

Micrófono USB de escritorio con RGB, reducción ENC, DSP y botón táctil de silencio.

Identificación del producto
Marca: UGREEN
Referencia: 35629
Categoría: MICRÓFONOS') OR  (name IS NOT DISTINCT FROM 'UGREEN Micrófono de escritorio CM769' AND description IS NOT DISTINCT FROM 'Tu voz en primer plano.

Una opción para preparar tus grabaciones y comunicaciones.

Especificaciones técnicas
Micrófono USB de escritorio con RGB, reducción ENC, DSP y botón táctil de silencio.

Identificación del producto
Marca: UGREEN
Referencia: 35629
Categoría: MICRÓFONOS

Compatibilidad y uso
Comprueba la entrada de audio, el receptor y los accesorios necesarios para tu equipo.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: eb8543f7-13dd-4bea-8b5b-0ddccd0fe5c8'; END IF;
UPDATE public.products SET name='UGREEN Soporte magnético vehicular LP845', description='Mantén tu teléfono a la vista.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Soporte magnético LP845 para rejilla de ventilación con giro de 360°; requiere montaje compatible.

Identificación del producto
Marca: UGREEN
Referencia: LP845
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='eda4d119-9fc8-4df5-ac73-372e6d1d1baf'::uuid AND model IS NOT DISTINCT FROM 'LP845' AND ( (name IS NOT DISTINCT FROM 'SOPORTE MAGNETICO UGREEN PARA AUTO' AND description IS NOT DISTINCT FROM 'Mantén tu teléfono a la vista

Soporte magnético LP845 para rejilla de ventilación con giro de 360°; requiere montaje compatible.

Identificación del producto
Marca: UGREEN
Referencia: LP845
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'SOPORTE MAGNETICO UGREEN PARA AUTO' AND description IS NOT DISTINCT FROM 'Mantén tu teléfono a la vista

Soporte magnético LP845 para rejilla de ventilación con giro de 360°; requiere montaje compatible.

Identificación del producto
Marca: UGREEN
Referencia: LP845
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'UGREEN Soporte magnético vehicular LP845' AND description IS NOT DISTINCT FROM 'Mantén tu teléfono a la vista.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Soporte magnético LP845 para rejilla de ventilación con giro de 360°; requiere montaje compatible.

Identificación del producto
Marca: UGREEN
Referencia: LP845
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: eda4d119-9fc8-4df5-ac73-372e6d1d1baf'; END IF;
UPDATE public.products SET name='UGREEN Cargador 45 W 65050B', description='Carga rápida de 45 W.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
USB-C, tecnología GaN, Power Delivery y enchufe americano fijo.

Identificación del producto
Marca: UGREEN
Referencia: 65050B
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='f02b5340-3231-42ed-a806-a5db416e2be0'::uuid AND model IS NOT DISTINCT FROM '65050B' AND ( (name IS NOT DISTINCT FROM 'Cargador de 45W' AND description IS NOT DISTINCT FROM 'Carga rápida de 45 W

USB-C, tecnología GaN, Power Delivery y enchufe americano fijo.

Identificación del producto
Marca: UGREEN
Referencia: 65050B
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'Cargador de 45W' AND description IS NOT DISTINCT FROM 'Carga rápida de 45 W

USB-C, tecnología GaN, Power Delivery y enchufe americano fijo.

Identificación del producto
Marca: UGREEN
Referencia: 65050B
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cargador 45 W 65050B' AND description IS NOT DISTINCT FROM 'Carga rápida de 45 W.

Organiza tu rutina de carga y elige la potencia adecuada para tus equipos.

Especificaciones técnicas
USB-C, tecnología GaN, Power Delivery y enchufe americano fijo.

Identificación del producto
Marca: UGREEN
Referencia: 65050B
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: f02b5340-3231-42ed-a806-a5db416e2be0'; END IF;
UPDATE public.products SET name='UGREEN Power Bank magnética PB570 10.000 mAh 30 W negra', description='Energía magnética y portátil.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
PB570 negro de 10.000 mAh y potencia anunciada de 30 W.

Identificación del producto
Marca: UGREEN
Referencia: 75982B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='f058a8ab-d068-4c34-a601-3e74d92abae6'::uuid AND model IS NOT DISTINCT FROM '75982B' AND ( (name IS NOT DISTINCT FROM 'POWER BANK MAGNETICO PB570 75982B 30W 10000mAh NEGRO UGREEN' AND description IS NOT DISTINCT FROM 'Energía magnética y portátil

PB570 negro de 10.000 mAh y potencia anunciada de 30 W.

Identificación del producto
Marca: UGREEN
Referencia: 75982B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'POWER BANK MAGNETICO PB570 75982B 30W 10000mAh NEGRO UGREEN' AND description IS NOT DISTINCT FROM 'Energía magnética y portátil

PB570 negro de 10.000 mAh y potencia anunciada de 30 W.

Identificación del producto
Marca: UGREEN
Referencia: 75982B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.') OR  (name IS NOT DISTINCT FROM 'UGREEN Power Bank magnética PB570 10.000 mAh 30 W negra' AND description IS NOT DISTINCT FROM 'Energía magnética y portátil.

Lleva energía de respaldo cuando estés lejos de un enchufe.

Especificaciones técnicas
PB570 negro de 10.000 mAh y potencia anunciada de 30 W.

Identificación del producto
Marca: UGREEN
Referencia: 75982B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: f058a8ab-d068-4c34-a601-3e74d92abae6'; END IF;
UPDATE public.products SET name='UGREEN Splitter HDMI CM570', description='Una señal para cuatro pantallas.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
Splitter con una entrada y cuatro salidas HDMI, hasta 4K a 60 Hz y 18 Gbps según la ficha.

Identificación del producto
Marca: UGREEN
Referencia: CM570
Categoría: VARIOS

Compatibilidad y uso
Comprueba las interfaces y dimensiones requeridas antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='f1391ffa-bf06-460d-be37-2efa9ccd1b73'::uuid AND model IS NOT DISTINCT FROM 'CM570' AND ( (name IS NOT DISTINCT FROM 'Splitter HDMI' AND description IS NOT DISTINCT FROM 'Una señal para cuatro pantallas

Splitter con una entrada y cuatro salidas HDMI, hasta 4K a 60 Hz y 18 Gbps según la ficha.

Identificación del producto
Marca: UGREEN
Referencia: CM570
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'Splitter HDMI' AND description IS NOT DISTINCT FROM 'Una señal para cuatro pantallas

Splitter con una entrada y cuatro salidas HDMI, hasta 4K a 60 Hz y 18 Gbps según la ficha.

Identificación del producto
Marca: UGREEN
Referencia: CM570
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'UGREEN Splitter HDMI CM570' AND description IS NOT DISTINCT FROM 'Una señal para cuatro pantallas.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
Splitter con una entrada y cuatro salidas HDMI, hasta 4K a 60 Hz y 18 Gbps según la ficha.

Identificación del producto
Marca: UGREEN
Referencia: CM570
Categoría: VARIOS

Compatibilidad y uso
Comprueba las interfaces y dimensiones requeridas antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: f1391ffa-bf06-460d-be37-2efa9ccd1b73'; END IF;
UPDATE public.products SET name='UGREEN Cable USB-C a USB-C L530 240 W 1 m', description='Carga de alta potencia en un metro.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
USB-C a USB-C L530 de hasta 240 W PD y 5 A.

Identificación del producto
Marca: UGREEN
Referencia: 65866
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='f713c25f-33aa-4dce-b514-65dd5dc0845e'::uuid AND model IS NOT DISTINCT FROM '65866' AND ( (name IS NOT DISTINCT FROM 'CABLE USB C A USB C 240W L530 1M' AND description IS NOT DISTINCT FROM 'Carga de alta potencia en un metro

USB-C a USB-C L530 de hasta 240 W PD y 5 A.

Identificación del producto
Marca: UGREEN
Referencia: 65866
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'CABLE USB C A USB C 240W L530 1M' AND description IS NOT DISTINCT FROM 'Carga de alta potencia en un metro

USB-C a USB-C L530 de hasta 240 W PD y 5 A.

Identificación del producto
Marca: UGREEN
Referencia: 65866
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable USB-C a USB-C L530 240 W 1 m' AND description IS NOT DISTINCT FROM 'Carga de alta potencia en un metro.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
USB-C a USB-C L530 de hasta 240 W PD y 5 A.

Identificación del producto
Marca: UGREEN
Referencia: 65866
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: f713c25f-33aa-4dce-b514-65dd5dc0845e'; END IF;
UPDATE public.products SET name='UGREEN Cámara web CM381 4K 30 FPS', description='Imagen clara para tus videollamadas.

Complementa tu estación de trabajo con una solución dedicada.

Especificaciones técnicas
Cámara web 4K a 30 FPS, autofocus, micrófonos duales y corrección de iluminación.

Identificación del producto
Marca: UGREEN
Referencia: CM381
Categoría: PERIFÉRICOS

Compatibilidad y uso
Comprueba el sistema operativo, la conexión y las funciones admitidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='f8ffa888-fbf1-4cda-89aa-32c3d1a757f4'::uuid AND model IS NOT DISTINCT FROM 'CM381' AND ( (name IS NOT DISTINCT FROM 'Cámara web 4k 30FPS' AND description IS NOT DISTINCT FROM 'Imagen clara para tus videollamadas

Cámara web 4K a 30 FPS, autofocus, micrófonos duales y corrección de iluminación.

Identificación del producto
Marca: UGREEN
Referencia: CM381
Categoría: PERIFÉRICOS') OR  (name IS NOT DISTINCT FROM 'Cámara web 4k 30FPS' AND description IS NOT DISTINCT FROM 'Imagen clara para tus videollamadas

Cámara web 4K a 30 FPS, autofocus, micrófonos duales y corrección de iluminación.

Identificación del producto
Marca: UGREEN
Referencia: CM381
Categoría: PERIFÉRICOS') OR  (name IS NOT DISTINCT FROM 'UGREEN Cámara web CM381 4K 30 FPS' AND description IS NOT DISTINCT FROM 'Imagen clara para tus videollamadas.

Complementa tu estación de trabajo con una solución dedicada.

Especificaciones técnicas
Cámara web 4K a 30 FPS, autofocus, micrófonos duales y corrección de iluminación.

Identificación del producto
Marca: UGREEN
Referencia: CM381
Categoría: PERIFÉRICOS

Compatibilidad y uso
Comprueba el sistema operativo, la conexión y las funciones admitidas.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: f8ffa888-fbf1-4cda-89aa-32c3d1a757f4'; END IF;
UPDATE public.products SET name='UGREEN Cable USB-C a USB-C US316 100 W', description='Carga y datos en formato compacto.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
USB-C a USB-C de 1 m, hasta 100 W y USB 2.0 hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: 70427
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='fa999dcc-defd-4379-a1b6-1eeb72756108'::uuid AND model IS NOT DISTINCT FROM '70427' AND ( (name IS NOT DISTINCT FROM 'CABLE USB C A USB C 100W 5A NORMAL  US316' AND description IS NOT DISTINCT FROM 'Carga y datos en formato compacto

USB-C a USB-C de 1 m, hasta 100 W y USB 2.0 hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: 70427
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'CABLE USB C A USB C 100W 5A NORMAL  US316' AND description IS NOT DISTINCT FROM 'Carga y datos en formato compacto

USB-C a USB-C de 1 m, hasta 100 W y USB 2.0 hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: 70427
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable USB-C a USB-C US316 100 W' AND description IS NOT DISTINCT FROM 'Carga y datos en formato compacto.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
USB-C a USB-C de 1 m, hasta 100 W y USB 2.0 hasta 480 Mbps.

Identificación del producto
Marca: UGREEN
Referencia: 70427
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: fa999dcc-defd-4379-a1b6-1eeb72756108'; END IF;
UPDATE public.products SET name='UGREEN Estuche LP128 para disco de 2,5 pulgadas', description='Protege tu disco durante el transporte.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
Estuche LP128 para disco externo de 2,5 pulgadas y accesorios pequeños.

Identificación del producto
Marca: UGREEN
Referencia: 40707
Categoría: VARIOS

Compatibilidad y uso
Comprueba las interfaces y dimensiones requeridas antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='fb60c8ae-9843-4905-b6b9-c0fce6a2977c'::uuid AND model IS NOT DISTINCT FROM '40707' AND ( (name IS NOT DISTINCT FROM 'ESTUCHE DE DISCO DURO 2.5 UGREEN LP128' AND description IS NOT DISTINCT FROM 'Protege tu disco durante el transporte

Estuche LP128 para disco externo de 2,5 pulgadas y accesorios pequeños.

Identificación del producto
Marca: UGREEN
Referencia: 40707
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'ESTUCHE DE DISCO DURO 2.5 UGREEN LP128' AND description IS NOT DISTINCT FROM 'Protege tu disco durante el transporte

Estuche LP128 para disco externo de 2,5 pulgadas y accesorios pequeños.

Identificación del producto
Marca: UGREEN
Referencia: 40707
Categoría: VARIOS') OR  (name IS NOT DISTINCT FROM 'UGREEN Estuche LP128 para disco de 2,5 pulgadas' AND description IS NOT DISTINCT FROM 'Protege tu disco durante el transporte.

Integra este accesorio en tu instalación tecnológica según la función indicada.

Especificaciones técnicas
Estuche LP128 para disco externo de 2,5 pulgadas y accesorios pequeños.

Identificación del producto
Marca: UGREEN
Referencia: 40707
Categoría: VARIOS

Compatibilidad y uso
Comprueba las interfaces y dimensiones requeridas antes de comprar.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: fb60c8ae-9843-4905-b6b9-c0fce6a2977c'; END IF;
UPDATE public.products SET name='UGREEN Extensión USB 3.0 US129', description='Amplía el alcance de USB 3.0.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Extensión de 1,5 m con hasta 5 Gbps y funcionamiento Plug and Play.

Identificación del producto
Marca: UGREEN
Referencia: US129
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='fe8fd323-f3b9-47d1-8739-d55884e592c9'::uuid AND model IS NOT DISTINCT FROM 'US129' AND ( (name IS NOT DISTINCT FROM 'EXT USB 3.0 SuperSpeed ​​de hasta 5 Gbps,Diseño plug-and-play de 1,5 m de longitud' AND description IS NOT DISTINCT FROM 'Amplía el alcance de USB 3.0

Extensión de 1,5 m con hasta 5 Gbps y funcionamiento Plug and Play.

Identificación del producto
Marca: UGREEN
Referencia: US129
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'EXT USB 3.0 SuperSpeed ​​de hasta 5 Gbps,Diseño plug-and-play de 1,5 m de longitud' AND description IS NOT DISTINCT FROM 'Amplía el alcance de USB 3.0

Extensión de 1,5 m con hasta 5 Gbps y funcionamiento Plug and Play.

Identificación del producto
Marca: UGREEN
Referencia: US129
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Extensión USB 3.0 US129' AND description IS NOT DISTINCT FROM 'Amplía el alcance de USB 3.0.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Extensión de 1,5 m con hasta 5 Gbps y funcionamiento Plug and Play.

Identificación del producto
Marca: UGREEN
Referencia: US129
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: fe8fd323-f3b9-47d1-8739-d55884e592c9'; END IF;
UPDATE public.products SET name='UGREEN Adaptador OTG USB-C a USB-A', description='Conecta accesorios USB a tu equipo.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Adaptador OTG USB-C a USB-A; confirma velocidad exacta y compatibilidad del periférico.

Identificación del producto
Marca: UGREEN
Referencia: 25199
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='ff25e01b-7bfc-4497-9230-fe6366027b5f'::uuid AND model IS NOT DISTINCT FROM '25199' AND ( (name IS NOT DISTINCT FROM 'Adaptador Otg Usb C 3.1 A Usb 3.0 Thunderbolt3 A Usb/ Ugreen' AND description IS NOT DISTINCT FROM 'Conecta accesorios USB a tu equipo

Adaptador OTG USB-C a USB-A; confirma velocidad exacta y compatibilidad del periférico.

Identificación del producto
Marca: UGREEN
Referencia: 25199
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'Adaptador Otg Usb C 3.1 A Usb 3.0 Thunderbolt3 A Usb/ Ugreen' AND description IS NOT DISTINCT FROM 'Conecta accesorios USB a tu equipo

Adaptador OTG USB-C a USB-A; confirma velocidad exacta y compatibilidad del periférico.

Identificación del producto
Marca: UGREEN
Referencia: 25199
Categoría: ACCESORIOS PARA CELULARES') OR  (name IS NOT DISTINCT FROM 'UGREEN Adaptador OTG USB-C a USB-A' AND description IS NOT DISTINCT FROM 'Conecta accesorios USB a tu equipo.

Complementa el uso diario de tus dispositivos con un accesorio dedicado.

Especificaciones técnicas
Adaptador OTG USB-C a USB-A; confirma velocidad exacta y compatibilidad del periférico.

Identificación del producto
Marca: UGREEN
Referencia: 25199
Categoría: ACCESORIOS PARA CELULARES

Compatibilidad y uso
Comprueba el conector, dimensiones o sistema compatible según el accesorio.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: ff25e01b-7bfc-4497-9230-fe6366027b5f'; END IF;
UPDATE public.products SET name='UGREEN Cable UNO USB-C 100 W 1 m púrpura', description='Carga con estilo en color púrpura.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable UNO L509 de 1 m y hasta 100 W.

Identificación del producto
Marca: UGREEN
Referencia: 65092
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='ff4f585d-cccf-479b-b4f2-2781b5a394c4'::uuid AND model IS NOT DISTINCT FROM '65092' AND ( (name IS NOT DISTINCT FROM 'CABLE DE TIPO C UNO CARGA RAPIDA 100W PURPURA 1m UGREEN' AND description IS NOT DISTINCT FROM 'Carga con estilo en color púrpura

Cable UNO L509 de 1 m y hasta 100 W.

Identificación del producto
Marca: UGREEN
Referencia: 65092
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'CABLE DE TIPO C UNO CARGA RAPIDA 100W PURPURA 1m UGREEN' AND description IS NOT DISTINCT FROM 'Carga con estilo en color púrpura

Cable UNO L509 de 1 m y hasta 100 W.

Identificación del producto
Marca: UGREEN
Referencia: 65092
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Cable UNO USB-C 100 W 1 m púrpura' AND description IS NOT DISTINCT FROM 'Carga con estilo en color púrpura.

Una conexión práctica para tu espacio de trabajo o tus accesorios de uso diario.

Especificaciones técnicas
Cable UNO L509 de 1 m y hasta 100 W.

Identificación del producto
Marca: UGREEN
Referencia: 65092
Categoría: CABLES

Compatibilidad y uso
Comprueba los conectores y las funciones admitidas por ambos equipos. La velocidad máxima depende de toda la conexión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: ff4f585d-cccf-479b-b4f2-2781b5a394c4'; END IF;
UPDATE public.products SET name='UGREEN Hub CR106 USB 2.0 cuatro puertos', description='Más conexiones para tu escritorio.

Centraliza conexiones y reduce la necesidad de intercambiar accesorios constantemente.

Especificaciones técnicas
Hub USB 2.0 de cuatro puertos.

Identificación del producto
Marca: UGREEN
Referencia: CR106
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.' WHERE id='ff7ee10b-1616-47f4-91a4-8496418dc147'::uuid AND model IS NOT DISTINCT FROM 'CR106' AND ( (name IS NOT DISTINCT FROM 'USB 2.0 HUB 4 Puertos' AND description IS NOT DISTINCT FROM 'Más conexiones para tu escritorio

Hub USB 2.0 de cuatro puertos.

Identificación del producto
Marca: UGREEN
Referencia: CR106
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.') OR  (name IS NOT DISTINCT FROM 'USB 2.0 HUB 4 Puertos' AND description IS NOT DISTINCT FROM 'Más conexiones para tu escritorio

Hub USB 2.0 de cuatro puertos.

Identificación del producto
Marca: UGREEN
Referencia: CR106
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.') OR  (name IS NOT DISTINCT FROM 'UGREEN Hub CR106 USB 2.0 cuatro puertos' AND description IS NOT DISTINCT FROM 'Más conexiones para tu escritorio.

Centraliza conexiones y reduce la necesidad de intercambiar accesorios constantemente.

Especificaciones técnicas
Hub USB 2.0 de cuatro puertos.

Identificación del producto
Marca: UGREEN
Referencia: CR106
Categoría: HUBS

Compatibilidad y uso
Comprueba los puertos, el sistema operativo y las funciones de vídeo o alimentación que admite el equipo anfitrión.

Contenido del paquete
Consulta la presentación y los accesorios incluidos si necesitas un componente específico.'));
GET DIAGNOSTICS n = ROW_COUNT;
IF n <> 1 THEN RAISE EXCEPTION 'Registro cambiado o ausente: ff7ee10b-1616-47f4-91a4-8496418dc147'; END IF;
END;
$$;
COMMIT;