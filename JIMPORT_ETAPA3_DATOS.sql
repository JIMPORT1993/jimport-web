BEGIN;
-- Actualiza únicamente nombre y descripción; evita sobrescribir ediciones posteriores.
UPDATE public.products SET name='Power Bank Nexode de 25.000 mAh • 200W PB722', description='Energía portátil para equipos compatibles con carga USB.

Especificaciones técnicas
Capacidad nominal: 25.000 mAh (90 Wh). Potencia total: hasta 200 W. Dos USB-C y un USB-A. USB-C1 hasta 140 W; USB-C2 hasta 100 W; recarga hasta 65 W. Pantalla TFT. Sin carga inalámbrica.

Compatibilidad y uso
Portátiles, tabletas y teléfonos compatibles con USB Power Delivery. La potencia depende del cable y del reparto entre puertos.

Referencia de consulta
https://eu.ugreen.com/es-es/products/ugreen-nexode-power-bank-200w-25000mah' WHERE id='0298ee11-b5f2-4be0-97f7-4983c7512b91'::uuid AND model IS NOT DISTINCT FROM '35525B' AND name IS NOT DISTINCT FROM 'Power Bank Nexode de 25.000 mAh • 200W PB722' AND description IS NOT DISTINCT FROM 'Energía para jornadas exigentes

25.000 mAh y hasta 200 W de potencia total; pantalla digital y energía nominal de 90 Wh.

Identificación del producto
Marca: UGREEN
Referencia: 35525B
Categoría: POWER BANKS

Compatibilidad y uso
La potencia efectiva depende de la salida, el cable y el dispositivo. Para viajes, consulta las reglas de la aerolínea.

Referencia de consulta
https://eu.ugreen.com/es-es/products/ugreen-nexode-power-bank-200w-25000mah';
UPDATE public.products SET name='UGREEN CM578 – Carcasa SSD M.2 NVMe USB-C 10 Gbps', description='Convierte un SSD NVMe compatible en almacenamiento portátil sin herramientas.

Especificaciones técnicas
USB 3.2 Gen 2 hasta 10 Gbps, UASP, aluminio, color negro. Formatos M.2 2230, 2242, 2260 y 2280; llaves M y B+M para NVMe.

Compatibilidad y uso
Windows, macOS y Linux. Comprueba el protocolo del SSD y la velocidad del puerto anfitrión. La capacidad máxima no se anuncia porque la ficha oficial presenta cifras contradictorias.

Contenido del paquete
Carcasa y cables USB-C a USB-C y USB-C a USB-A según fabricante.' WHERE id='1364bcaa-8be3-4bc3-8337-a8cada97edd0'::uuid AND model IS NOT DISTINCT FROM '15512' AND name IS NOT DISTINCT FROM 'ENCLOUSER PARA DISCO DURO M.2 NVMe SSD CM578 15512 UGREEN' AND description IS NOT DISTINCT FROM 'Convierte tu SSD en almacenamiento externo

Carcasa para unidades M.2 NVMe SSD; verifica formato y dimensiones antes de comprar.

Identificación del producto
Marca: UGREEN
Referencia: 15512
Categoría: VARIOS';
UPDATE public.products SET name='Anker Nano 45 W con pantalla inteligente – Blanco', description='Carga compacta con información de potencia en pantalla y clavijas plegables.

Especificaciones técnicas
USB-C, Power Delivery hasta 45 W, ajuste de potencia según el equipo, pantalla no táctil.

Compatibilidad y uso
Teléfonos y otros dispositivos USB-C compatibles con PD. La potencia depende del dispositivo y cable.

Contenido del paquete
Cargador; consulta si la presentación local incluye cable.' WHERE id='8dacc8a1-44f7-4a6d-900c-17fa2ae12570'::uuid AND model IS NOT DISTINCT FROM 'A121D' AND name IS NOT DISTINCT FROM 'Cargador anker nano 45w con pantalla BLANCO' AND description IS NOT DISTINCT FROM 'Control de carga en color blanco

Anker Nano de hasta 45 W con pantalla y ajuste inteligente de potencia.

Identificación del producto
Marca: ANKER
Referencia: A121D
Categoría: CARGADORES

Compatibilidad y uso
La potencia efectiva depende del dispositivo, protocolo y cable; en modelos multipuerto puede repartirse entre las salidas.';
UPDATE public.products SET name='DJI Mic Mini – Adaptador Lightning para teléfono', description='Conecta el receptor Mic Mini a un dispositivo Apple con puerto Lightning para grabar audio.

Especificaciones técnicas
Conector Lightning; peso aproximado 2 g.

Compatibilidad y uso
Receptor DJI Mic Mini y dispositivos Lightning compatibles, incluidos iPhone 14 y anteriores. No compatible con DJI Mic ni DJI Mic 2.

Contenido del paquete
Un adaptador Lightning; receptor no incluido.' WHERE id='be6bc73d-3036-4bdb-9511-54f9bf030b2c'::uuid AND model IS NOT DISTINCT FROM 'ADAPTADOR' AND name IS NOT DISTINCT FROM 'DJI Mic Mini Adaptador para Teléfono Móvil (Lightning)' AND description IS NOT DISTINCT FROM 'Conecta DJI Mic Mini a Lightning

Adaptador para el receptor DJI Mic Mini y equipos Apple con Lightning; no compatible con DJI Mic ni Mic 2.

Identificación del producto
Marca: DJI
Referencia: ADAPTADOR
Categoría: MICRÓFONOS';
UPDATE public.products SET name='DJI Mic Mini – Kit inalámbrico de 2 transmisores y receptor', description='Audio inalámbrico para entrevistas y creación de contenido.

Especificaciones técnicas
Transmisores de aproximadamente 10 g, captación omnidireccional, reducción de ruido en dos niveles y limitación automática. Alcance anunciado hasta 400 m en condiciones de prueba; autonomía conjunta hasta 48 horas con estuche bajo condiciones del fabricante.

Compatibilidad y uso
Conexión mediante receptor a equipos compatibles; verifica el adaptador requerido por tu teléfono o cámara.

Contenido del paquete
Dos transmisores, receptor y estuche de carga según el registro de JIMPORT. Confirma los accesorios adicionales antes de comprar.' WHERE id='c6a5fb2f-0ee9-4f6c-85bc-82e5e6552038'::uuid AND model IS NOT DISTINCT FROM 'MIC MINI' AND name IS NOT DISTINCT FROM 'MICRÓFONOS DJI MIC MINI' AND description IS NOT DISTINCT FROM 'Audio inalámbrico para tus contenidos

DJI Mic Mini con dos transmisores, receptor y estuche de carga; reducción de ruido y limitación según la ficha.

Identificación del producto
Marca: DJI
Referencia: MIC MINI
Categoría: MICRÓFONOS';
COMMIT;