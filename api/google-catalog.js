// Fuente de datos pública y dinámica de Meta Commerce Manager.
// Solo usa la misma clave pública publishable del sitio. No lee inventario privado.
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jzthabpvevvustttlreb.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_i90Ns7-JD-iNInfajvHy8Q_3_TzOMUK';
const SITE = 'https://jimport-web.vercel.app';
const HEADERS = ['id','title','description','availability','condition','price','link','image_link','brand','additional_image_link','product_type'];
// Fotografías antiguas descartadas por el catálogo público (app.js).
const DISCARDED = new Set([
  "/assets/productos/0298ee11-b5f2-4be0-97f7-4983c7512b91/43478b16560998c8.webp",
  "/assets/productos/04e97f94-4e9b-4a0e-828c-251b0eb96ce9/0f8ea1da1d065b04.webp",
  "/assets/productos/04e97f94-4e9b-4a0e-828c-251b0eb96ce9/36060f04848b59db.webp",
  "/assets/productos/04e97f94-4e9b-4a0e-828c-251b0eb96ce9/37db4f77ae3d9bd8.webp",
  "/assets/productos/04e97f94-4e9b-4a0e-828c-251b0eb96ce9/849b9f327d030ef8.webp",
  "/assets/productos/04e97f94-4e9b-4a0e-828c-251b0eb96ce9/a00e9ebe33754bb7.webp",
  "/assets/productos/04e97f94-4e9b-4a0e-828c-251b0eb96ce9/d053e71fc3f2f476.webp",
  "/assets/productos/0b5b48d9-5d59-4da8-b410-c35608e3edb7/4dc8b79a34fad8b3.webp",
  "/assets/productos/0b5b48d9-5d59-4da8-b410-c35608e3edb7/4ecc89ed79047e45.webp",
  "/assets/productos/0b5b48d9-5d59-4da8-b410-c35608e3edb7/7edea68ccedc25b4.webp",
  "/assets/productos/0b5b48d9-5d59-4da8-b410-c35608e3edb7/d4389544daf247a8.webp",
  "/assets/productos/0b5b48d9-5d59-4da8-b410-c35608e3edb7/dfd4d20f725c0c2d.webp",
  "/assets/productos/0b5b48d9-5d59-4da8-b410-c35608e3edb7/e3ff19a68fb0a96e.webp",
  "/assets/productos/123b6847-7ec2-414e-89d4-617bf4b73260/02eeaf1ee0e24650.webp",
  "/assets/productos/13062d25-85fc-4d9a-b0bb-f424701e2a15/a167849424b8dbdb.webp",
  "/assets/productos/1444e0b6-8858-4155-a7d0-83988fb9e697/0511ce0af248faa0.webp",
  "/assets/productos/1444e0b6-8858-4155-a7d0-83988fb9e697/12f250339c0bf99d.webp",
  "/assets/productos/1444e0b6-8858-4155-a7d0-83988fb9e697/5494aa709d1900c7.webp",
  "/assets/productos/1444e0b6-8858-4155-a7d0-83988fb9e697/ca0d970100e7c696.webp",
  "/assets/productos/1444e0b6-8858-4155-a7d0-83988fb9e697/d89080821d241e2d.webp",
  "/assets/productos/1444e0b6-8858-4155-a7d0-83988fb9e697/f6caa8b75922b1e5.webp",
  "/assets/productos/1609292c-421c-44a1-b81c-6ed8a329846f/31669474cd0c927f.webp",
  "/assets/productos/1609292c-421c-44a1-b81c-6ed8a329846f/517e66477aa08207.webp",
  "/assets/productos/1609292c-421c-44a1-b81c-6ed8a329846f/8f7ded3ac0a98ee7.webp",
  "/assets/productos/1609292c-421c-44a1-b81c-6ed8a329846f/b5775e53ded987a9.webp",
  "/assets/productos/1609292c-421c-44a1-b81c-6ed8a329846f/db70c38186340edb.webp",
  "/assets/productos/1609292c-421c-44a1-b81c-6ed8a329846f/f3145616c1089067.webp",
  "/assets/productos/170011d7-41fa-4b86-a489-5e5d9a1c8991/04f542c6c890dcd4.webp",
  "/assets/productos/170011d7-41fa-4b86-a489-5e5d9a1c8991/16d3da99cbc9cff9.webp",
  "/assets/productos/170011d7-41fa-4b86-a489-5e5d9a1c8991/1f7d3708ce89226d.webp",
  "/assets/productos/170011d7-41fa-4b86-a489-5e5d9a1c8991/2b38a07511a92c2c.webp",
  "/assets/productos/170011d7-41fa-4b86-a489-5e5d9a1c8991/8884f2c8e6375d96.webp",
  "/assets/productos/170011d7-41fa-4b86-a489-5e5d9a1c8991/df00724a8e3568b6.webp",
  "/assets/productos/18967a43-2627-4776-89a3-9fbe639870c9/2c8c6ebb7dd275a5.webp",
  "/assets/productos/18967a43-2627-4776-89a3-9fbe639870c9/545d931edf3f8cc8.webp",
  "/assets/productos/18967a43-2627-4776-89a3-9fbe639870c9/65a4a68b3b211ed8.webp",
  "/assets/productos/18967a43-2627-4776-89a3-9fbe639870c9/7500bc1ba6d52132.webp",
  "/assets/productos/18967a43-2627-4776-89a3-9fbe639870c9/79bfad3d4d0268b5.webp",
  "/assets/productos/18967a43-2627-4776-89a3-9fbe639870c9/a4ddb8188673b44e.webp",
  "/assets/productos/18967a43-2627-4776-89a3-9fbe639870c9/a4fb87c85307c561.webp",
  "/assets/productos/2668c986-34dc-4df4-9189-ffa335d9187c/134b8da6b7afc1a2.webp",
  "/assets/productos/2668c986-34dc-4df4-9189-ffa335d9187c/1cfab1b0f5911103.webp",
  "/assets/productos/2668c986-34dc-4df4-9189-ffa335d9187c/2004e7e916c374a3.webp",
  "/assets/productos/2668c986-34dc-4df4-9189-ffa335d9187c/9e74f3bd67e3de38.webp",
  "/assets/productos/2668c986-34dc-4df4-9189-ffa335d9187c/b076dd63cb10a50a.webp",
  "/assets/productos/2668c986-34dc-4df4-9189-ffa335d9187c/fe9bf9ac1e98ab6a.webp",
  "/assets/productos/3199259e-d1a3-4421-902d-ab020d99e5ff/1780dbe10c0c9d45.webp",
  "/assets/productos/3199259e-d1a3-4421-902d-ab020d99e5ff/1d3bfe9e6ac04e92.webp",
  "/assets/productos/3199259e-d1a3-4421-902d-ab020d99e5ff/78a933e4f119032f.webp",
  "/assets/productos/3199259e-d1a3-4421-902d-ab020d99e5ff/9af8e306d628d671.webp",
  "/assets/productos/3199259e-d1a3-4421-902d-ab020d99e5ff/c3860c8d4a6cd249.webp",
  "/assets/productos/3199259e-d1a3-4421-902d-ab020d99e5ff/c819c558c01bb5c7.webp",
  "/assets/productos/3199259e-d1a3-4421-902d-ab020d99e5ff/f673031309cb65bb.webp",
  "/assets/productos/35452a96-f496-4724-9e43-4172c01d9fcf/40d8ac3e8d067517.webp",
  "/assets/productos/35452a96-f496-4724-9e43-4172c01d9fcf/b5eab7c61eb541cf.webp",
  "/assets/productos/3738a3b3-962a-466a-acfb-a0dadd98888a/20faedc10d8e33d7.webp",
  "/assets/productos/3738a3b3-962a-466a-acfb-a0dadd98888a/3bb42ab9e2e9d388.webp",
  "/assets/productos/3738a3b3-962a-466a-acfb-a0dadd98888a/ba7baebe31a20892.webp",
  "/assets/productos/3738a3b3-962a-466a-acfb-a0dadd98888a/d28684acaceb7ee3.webp",
  "/assets/productos/3934beba-4ddd-4fee-bd51-363a114cdd23/69cd5d4dcd362ce5.webp",
  "/assets/productos/3b542586-96e2-49b3-9ac9-efcbfe0ce0b0/2338a8c8c9a89a5f.webp",
  "/assets/productos/3b542586-96e2-49b3-9ac9-efcbfe0ce0b0/2ca46d129d125d5d.webp",
  "/assets/productos/3b542586-96e2-49b3-9ac9-efcbfe0ce0b0/51d30b9832b0ad2e.webp",
  "/assets/productos/3b542586-96e2-49b3-9ac9-efcbfe0ce0b0/5d5ee436ba0b0ffc.webp",
  "/assets/productos/3b542586-96e2-49b3-9ac9-efcbfe0ce0b0/a83960e94807d722.webp",
  "/assets/productos/3b542586-96e2-49b3-9ac9-efcbfe0ce0b0/e3dfe2f4394880b9.webp",
  "/assets/productos/3b542586-96e2-49b3-9ac9-efcbfe0ce0b0/edf8f6d63d116b1e.webp",
  "/assets/productos/3f6a717d-546f-4e62-9285-113ad41cc2dc/65c99bffc3c72c69.webp",
  "/assets/productos/3f6a717d-546f-4e62-9285-113ad41cc2dc/7bf026a1e5513070.webp",
  "/assets/productos/3f6a717d-546f-4e62-9285-113ad41cc2dc/91831b93b551265a.webp",
  "/assets/productos/3f6a717d-546f-4e62-9285-113ad41cc2dc/a370dfb811c357a2.webp",
  "/assets/productos/3f6a717d-546f-4e62-9285-113ad41cc2dc/a9a41213955fe0fe.webp",
  "/assets/productos/3f6a717d-546f-4e62-9285-113ad41cc2dc/e30af289e7f48ad4.webp",
  "/assets/productos/3f6a717d-546f-4e62-9285-113ad41cc2dc/f6526440665ac290.webp",
  "/assets/productos/46230ff1-f6db-4c89-8e0c-8a3960fb1ea5/0934b91ad69f1af8.webp",
  "/assets/productos/46230ff1-f6db-4c89-8e0c-8a3960fb1ea5/34070eb59daddc5c.webp",
  "/assets/productos/46230ff1-f6db-4c89-8e0c-8a3960fb1ea5/6f575344969b94d5.webp",
  "/assets/productos/46230ff1-f6db-4c89-8e0c-8a3960fb1ea5/9eab968cb2a81dd5.webp",
  "/assets/productos/46230ff1-f6db-4c89-8e0c-8a3960fb1ea5/d549d74e7bd1a572.webp",
  "/assets/productos/46230ff1-f6db-4c89-8e0c-8a3960fb1ea5/fc3e302a46b7ba53.webp",
  "/assets/productos/53ed89eb-1060-452b-94ec-2f446ead31c4/ce947eb57efadbf2.webp",
  "/assets/productos/5423fc77-ae37-4bff-89b6-87c09553babe/983ab2db0ee128e1.webp",
  "/assets/productos/555bcdb3-d5b0-4b78-b052-76c1b6634997/127b2bcef91f95e9.webp",
  "/assets/productos/555bcdb3-d5b0-4b78-b052-76c1b6634997/41719f26c883c4ab.webp",
  "/assets/productos/555bcdb3-d5b0-4b78-b052-76c1b6634997/431b761d9fa7c023.webp",
  "/assets/productos/555bcdb3-d5b0-4b78-b052-76c1b6634997/540fcc8e983b7a0c.webp",
  "/assets/productos/555bcdb3-d5b0-4b78-b052-76c1b6634997/54d1cdcb6370fd74.webp",
  "/assets/productos/555bcdb3-d5b0-4b78-b052-76c1b6634997/b07935335ff7737b.webp",
  "/assets/productos/5f6c2894-b0d3-4751-8c22-e153a4b3a85f/48e47cf4c20598d2.webp",
  "/assets/productos/5f6c2894-b0d3-4751-8c22-e153a4b3a85f/6462955c701595ee.webp",
  "/assets/productos/5f6c2894-b0d3-4751-8c22-e153a4b3a85f/74dbf5cc84706b59.webp",
  "/assets/productos/5f6c2894-b0d3-4751-8c22-e153a4b3a85f/8c9f057ec5fc519a.webp",
  "/assets/productos/5f6c2894-b0d3-4751-8c22-e153a4b3a85f/94462ae1356295fc.webp",
  "/assets/productos/5f6c2894-b0d3-4751-8c22-e153a4b3a85f/cbe1dd7850f675ae.webp",
  "/assets/productos/5f6c2894-b0d3-4751-8c22-e153a4b3a85f/fc7140a26514404e.webp",
  "/assets/productos/618e38ea-9fdb-49dd-8221-de7c6df6508d/2a32a72f327d8bf6.webp",
  "/assets/productos/618e38ea-9fdb-49dd-8221-de7c6df6508d/3d6bf4c3f76f7069.webp",
  "/assets/productos/618e38ea-9fdb-49dd-8221-de7c6df6508d/46a4838dcf8e7b32.webp",
  "/assets/productos/618e38ea-9fdb-49dd-8221-de7c6df6508d/67bafc774232d788.webp",
  "/assets/productos/618e38ea-9fdb-49dd-8221-de7c6df6508d/b2a45855c0d1b0cd.webp",
  "/assets/productos/61b8e255-37bb-484f-b314-67902e921742/27b7426a141ba5dd.webp",
  "/assets/productos/61b8e255-37bb-484f-b314-67902e921742/2a6591c38b71eaab.webp",
  "/assets/productos/61b8e255-37bb-484f-b314-67902e921742/394ce5ec1eafa147.webp",
  "/assets/productos/61b8e255-37bb-484f-b314-67902e921742/832f478506a551a3.webp",
  "/assets/productos/61b8e255-37bb-484f-b314-67902e921742/919dc9824d579b42.webp",
  "/assets/productos/61b8e255-37bb-484f-b314-67902e921742/c2ee96045157d5b5.webp",
  "/assets/productos/61b8e255-37bb-484f-b314-67902e921742/da2df004d821d590.webp",
  "/assets/productos/621a820b-897e-44fc-9345-8601f8802ee6/0dcf968b9421a74f.webp",
  "/assets/productos/621a820b-897e-44fc-9345-8601f8802ee6/7ccc8f0fc52a4928.webp",
  "/assets/productos/621a820b-897e-44fc-9345-8601f8802ee6/cca52fb2c2eac16b.webp",
  "/assets/productos/68e0c65a-d206-4915-8db0-83dd3ed172a2/6452ad88120d43d5.webp",
  "/assets/productos/745f403a-f2ae-4c44-8684-5d63b421b365/79a9ab7dd0415937.webp",
  "/assets/productos/77124626-967c-48ea-82f7-3f1411191e26/4cd8357e2520c793.webp",
  "/assets/productos/77c2cb4f-53fd-405e-9cb3-73c128bd60d4/192e77197f6f82dc.webp",
  "/assets/productos/77c2cb4f-53fd-405e-9cb3-73c128bd60d4/5e35980c8907596b.webp",
  "/assets/productos/77c2cb4f-53fd-405e-9cb3-73c128bd60d4/61fa715da7205f0a.webp",
  "/assets/productos/77c2cb4f-53fd-405e-9cb3-73c128bd60d4/8181d96772514306.webp",
  "/assets/productos/77c2cb4f-53fd-405e-9cb3-73c128bd60d4/837860e3db894731.webp",
  "/assets/productos/77c2cb4f-53fd-405e-9cb3-73c128bd60d4/977904c68770a8f9.webp",
  "/assets/productos/77c2cb4f-53fd-405e-9cb3-73c128bd60d4/bd1c68ea7d071dd4.webp",
  "/assets/productos/7b08ac82-67d2-48e0-aec1-30c035a4afb0/1c259a72ffebe86c.webp",
  "/assets/productos/7b08ac82-67d2-48e0-aec1-30c035a4afb0/34285faf21e1ceeb.webp",
  "/assets/productos/7b08ac82-67d2-48e0-aec1-30c035a4afb0/734758b8a8fc39c4.webp",
  "/assets/productos/7b08ac82-67d2-48e0-aec1-30c035a4afb0/a0bb48aee7ee5683.webp",
  "/assets/productos/7b08ac82-67d2-48e0-aec1-30c035a4afb0/acf6637d6e71e73a.webp",
  "/assets/productos/7b08ac82-67d2-48e0-aec1-30c035a4afb0/cfd51581c109565a.webp",
  "/assets/productos/8300928e-5c90-4d5c-9970-d841706faa07/7f8c66a754cb7871.webp",
  "/assets/productos/89989750-eb11-46a3-a863-8ef910d20daa/0f325b22a242d2d7.webp",
  "/assets/productos/89989750-eb11-46a3-a863-8ef910d20daa/246d61245cf8d1d7.webp",
  "/assets/productos/89989750-eb11-46a3-a863-8ef910d20daa/30d193507d5b524d.webp",
  "/assets/productos/89989750-eb11-46a3-a863-8ef910d20daa/471ad9618204c698.webp",
  "/assets/productos/89989750-eb11-46a3-a863-8ef910d20daa/668c2d5ad1f8ab1e.webp",
  "/assets/productos/89989750-eb11-46a3-a863-8ef910d20daa/6d45a7cbafb0a1a7.webp",
  "/assets/productos/89989750-eb11-46a3-a863-8ef910d20daa/b2d757bf1c73982c.webp",
  "/assets/productos/94de4476-c8a7-496f-ac14-555edafd55e8/0d7ef46335f79c67.webp",
  "/assets/productos/94de4476-c8a7-496f-ac14-555edafd55e8/328f374a1ebdfd15.webp",
  "/assets/productos/94de4476-c8a7-496f-ac14-555edafd55e8/441e8d394457bfe0.webp",
  "/assets/productos/94de4476-c8a7-496f-ac14-555edafd55e8/5fd8d94dc3ff1984.webp",
  "/assets/productos/94de4476-c8a7-496f-ac14-555edafd55e8/6c0311aaabafacd6.webp",
  "/assets/productos/94de4476-c8a7-496f-ac14-555edafd55e8/852a404da3a1b393.webp",
  "/assets/productos/94de4476-c8a7-496f-ac14-555edafd55e8/cf72ce03d7f8c5f1.webp",
  "/assets/productos/953b9884-2124-4ec4-8209-2cf9e5b4e244/2c99ff85538e4969.webp",
  "/assets/productos/98243a60-e51a-4546-8fb6-f06b26293a9b/f58d4a80fceb721a.webp",
  "/assets/productos/98c22439-b634-41ff-bed1-c527f5c99093/0c58ed347f70ec34.webp",
  "/assets/productos/98c22439-b634-41ff-bed1-c527f5c99093/434e7321bd267569.webp",
  "/assets/productos/98c22439-b634-41ff-bed1-c527f5c99093/f6910531bfe5ae6f.webp",
  "/assets/productos/9ab3e4a3-5333-495b-81f7-5ffd285a741b/083175767ded0623.webp",
  "/assets/productos/9ab3e4a3-5333-495b-81f7-5ffd285a741b/5319c9a8ee91bfba.webp",
  "/assets/productos/9ab3e4a3-5333-495b-81f7-5ffd285a741b/c2f1e52529f21ec4.webp",
  "/assets/productos/9e563c96-6f97-4e2c-9487-c9911d28f3fd/11f6e22fdb40cd07.webp",
  "/assets/productos/9e563c96-6f97-4e2c-9487-c9911d28f3fd/7124eb2cdd8fbd74.webp",
  "/assets/productos/9e563c96-6f97-4e2c-9487-c9911d28f3fd/f185e697d1a4d5ba.webp",
  "/assets/productos/a03f8b59-11d1-4241-9c55-d27a77aa98a4/1e60f23e3375051e.webp",
  "/assets/productos/a03f8b59-11d1-4241-9c55-d27a77aa98a4/8495b129aef0e506.webp",
  "/assets/productos/a03f8b59-11d1-4241-9c55-d27a77aa98a4/861ab856645fd241.webp",
  "/assets/productos/a03f8b59-11d1-4241-9c55-d27a77aa98a4/d1c110c40dcc7e38.webp",
  "/assets/productos/a4243bfb-928a-4b21-b206-9a1267fbb03e/25f8df65d4e228d5.webp",
  "/assets/productos/a93274ca-e3de-44be-bfe3-e1053efcf79a/26e6553bc616a532.webp",
  "/assets/productos/a93274ca-e3de-44be-bfe3-e1053efcf79a/5a792f77bf474699.webp",
  "/assets/productos/a93274ca-e3de-44be-bfe3-e1053efcf79a/8997e2fd7da0d29e.webp",
  "/assets/productos/a93274ca-e3de-44be-bfe3-e1053efcf79a/a57fcf72bde903cd.webp",
  "/assets/productos/a93274ca-e3de-44be-bfe3-e1053efcf79a/a6783cc5a9d13dc8.webp",
  "/assets/productos/a93274ca-e3de-44be-bfe3-e1053efcf79a/ad7e5777d806e687.webp",
  "/assets/productos/af0b303f-910c-4619-b809-7d983a8f685b/066aa356e48fba7b.webp",
  "/assets/productos/af0b303f-910c-4619-b809-7d983a8f685b/3c8d6e2f9985b545.webp",
  "/assets/productos/af0b303f-910c-4619-b809-7d983a8f685b/40367dc5423e231e.webp",
  "/assets/productos/af0b303f-910c-4619-b809-7d983a8f685b/e7ed14167b604fd0.webp",
  "/assets/productos/b6c24ea5-56b5-466b-961b-7101523e3f26/27c5a28986354896.webp",
  "/assets/productos/b6c24ea5-56b5-466b-961b-7101523e3f26/574c4a8454ae9fbb.webp",
  "/assets/productos/b6c24ea5-56b5-466b-961b-7101523e3f26/b2f350d6f2ccd138.webp",
  "/assets/productos/b7231988-e8d4-4b89-bca9-05159f4e839f/6e76491d404f7c95.webp",
  "/assets/productos/b8932e6c-a67d-4469-90a3-fbbbdc53c5e8/149d9327a87b6c5d.webp",
  "/assets/productos/b8932e6c-a67d-4469-90a3-fbbbdc53c5e8/5bfe7aa42c282f07.webp",
  "/assets/productos/bf0f4744-58ba-49c9-9b11-be60a252a246/216f7a7e4444f854.webp",
  "/assets/productos/bf0f4744-58ba-49c9-9b11-be60a252a246/5003db4854b530a5.webp",
  "/assets/productos/bf0f4744-58ba-49c9-9b11-be60a252a246/8d1c6e2b86380edb.webp",
  "/assets/productos/bf0f4744-58ba-49c9-9b11-be60a252a246/8f6321158ce10cd9.webp",
  "/assets/productos/bf0f4744-58ba-49c9-9b11-be60a252a246/a95b4a77ef7218cc.webp",
  "/assets/productos/bf0f4744-58ba-49c9-9b11-be60a252a246/ef69e529057a98db.webp",
  "/assets/productos/c76b9747-5434-47c8-91b9-4a365a603c84/5b0e716189e1ee97.webp",
  "/assets/productos/c76b9747-5434-47c8-91b9-4a365a603c84/95118f8a66500b03.webp",
  "/assets/productos/d5ddb682-7df8-4661-8570-f159e6068624/2785cc6aeab4b6b6.webp",
  "/assets/productos/d5ddb682-7df8-4661-8570-f159e6068624/3d2c32f2c47347ac.webp",
  "/assets/productos/d5ddb682-7df8-4661-8570-f159e6068624/558178a133edda22.webp",
  "/assets/productos/d5ddb682-7df8-4661-8570-f159e6068624/731bac825158e83f.webp",
  "/assets/productos/d5ddb682-7df8-4661-8570-f159e6068624/8feab5dd6b611ae0.webp",
  "/assets/productos/d5ddb682-7df8-4661-8570-f159e6068624/e0e0cf0393d94546.webp",
  "/assets/productos/d989d7ea-6bda-44fd-8b1b-ca6dbae890e6/2e0657879d755fd8.webp",
  "/assets/productos/d989d7ea-6bda-44fd-8b1b-ca6dbae890e6/5e6a0380a2ddc581.webp",
  "/assets/productos/d989d7ea-6bda-44fd-8b1b-ca6dbae890e6/9624c35cbc58d1cd.webp",
  "/assets/productos/d989d7ea-6bda-44fd-8b1b-ca6dbae890e6/a28b075fffeb0021.webp",
  "/assets/productos/d989d7ea-6bda-44fd-8b1b-ca6dbae890e6/b29c5f12ff3d1103.webp",
  "/assets/productos/d989d7ea-6bda-44fd-8b1b-ca6dbae890e6/df0d603bc57f8f0b.webp",
  "/assets/productos/da69399b-1e98-4a42-854b-2151367993f9/05473a8325a5d911.webp",
  "/assets/productos/da69399b-1e98-4a42-854b-2151367993f9/22a861a33fa1b31a.webp",
  "/assets/productos/da69399b-1e98-4a42-854b-2151367993f9/23d72749af8b8005.webp",
  "/assets/productos/da69399b-1e98-4a42-854b-2151367993f9/4bbe9364b21e33e3.webp",
  "/assets/productos/da69399b-1e98-4a42-854b-2151367993f9/5d12c5ceaa3cc2d2.webp",
  "/assets/productos/da69399b-1e98-4a42-854b-2151367993f9/a091dc439ce15401.webp",
  "/assets/productos/da69399b-1e98-4a42-854b-2151367993f9/f3027089a6654f83.webp",
  "/assets/productos/e0933a65-22e2-4e63-8209-ace3e6a47f20/4444fe97f3fbe6da.webp",
  "/assets/productos/e0933a65-22e2-4e63-8209-ace3e6a47f20/4f4ea3de3b903f44.webp",
  "/assets/productos/e0933a65-22e2-4e63-8209-ace3e6a47f20/5e6a505238c04378.webp",
  "/assets/productos/e0933a65-22e2-4e63-8209-ace3e6a47f20/9665cdfe075e7f97.webp",
  "/assets/productos/e0933a65-22e2-4e63-8209-ace3e6a47f20/a14f6c64cd79d5d2.webp",
  "/assets/productos/e0933a65-22e2-4e63-8209-ace3e6a47f20/e7464d71c9601561.webp",
  "/assets/productos/e439b505-22e1-4ad8-bddf-98d7fd66a168/14c1931a52bafbee.webp",
  "/assets/productos/e439b505-22e1-4ad8-bddf-98d7fd66a168/5583e65f92bd4a9d.webp",
  "/assets/productos/e439b505-22e1-4ad8-bddf-98d7fd66a168/5c4694fc567b512c.webp",
  "/assets/productos/e439b505-22e1-4ad8-bddf-98d7fd66a168/8c27f78756262b76.webp",
  "/assets/productos/e439b505-22e1-4ad8-bddf-98d7fd66a168/b705d8dcc44cf39c.webp",
  "/assets/productos/e439b505-22e1-4ad8-bddf-98d7fd66a168/f372240f0d557b99.webp",
  "/assets/productos/e439b505-22e1-4ad8-bddf-98d7fd66a168/fd597b81750bd515.webp",
  "/assets/productos/eda4d119-9fc8-4df5-ac73-372e6d1d1baf/bccc34e51d5c583e.webp",
  "/assets/productos/f02b5340-3231-42ed-a806-a5db416e2be0/027faa7b1b9e857a.webp",
  "/assets/productos/f02b5340-3231-42ed-a806-a5db416e2be0/1ba7e7c986283370.webp",
  "/assets/productos/f02b5340-3231-42ed-a806-a5db416e2be0/231d81178eb43978.webp",
  "/assets/productos/f02b5340-3231-42ed-a806-a5db416e2be0/7fc010ad2e025b5d.webp",
  "/assets/productos/f02b5340-3231-42ed-a806-a5db416e2be0/91eca963445c1bd5.webp",
  "/assets/productos/f02b5340-3231-42ed-a806-a5db416e2be0/c94f7af4943774f9.webp",
  "/assets/productos/f058a8ab-d068-4c34-a601-3e74d92abae6/3e32b2111d5930e7.webp",
  "/assets/productos/f713c25f-33aa-4dce-b514-65dd5dc0845e/db0dbf2e1e61677f.webp",
  "/assets/productos/fb60c8ae-9843-4905-b6b9-c0fce6a2977c/9372694817f9a87a.webp",
  "/assets/productos/fe8fd323-f3b9-47d1-8739-d55884e592c9/b94f901d677c9098.webp"
]);
for (const path of [...DISCARDED]) { const marker='/assets/productos/'; const index=path.indexOf(marker); if(index>=0) DISCARDED.add('/storage/v1/object/public/jimport-product-images/'+path.slice(index+marker.length)); }

const norm = value => String(value ?? '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const slug = value => norm(value).replace(/[^a-z0-9]+/g,' ').trim();
const inStock = product => /^(en stock|disponible|in stock)$/.test(norm(product.stock));
const text = value => String(value ?? '').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const shorten = (value,n) => Array.from(text(value)).slice(0,n).join('');
const csvCell = value => '"' + String(value ?? '').replace(/"/g,'""') + '"';

async function readTable(table, params, range) {
  const url = new URL('/rest/v1/' + table, SUPABASE_URL);
  for (const [key,value] of Object.entries(params)) url.searchParams.set(key,value);
  const headers = {apikey:SUPABASE_KEY, Accept:'application/json'};
  if (range) Object.assign(headers,{Range:range,'Range-Unit':'items'});
  const response = await fetch(url,{headers,signal:AbortSignal.timeout(12000)});
  if (!response.ok) throw new Error('Supabase ' + table + ' HTTP ' + response.status);
  const body = await response.json();
  if (!Array.isArray(body)) throw new Error('Respuesta inesperada de ' + table);
  return body;
}

async function readProducts() {
  const result = [];
  const size = 500;
  for(let offset=0;offset<50000;offset+=size) {
    const page=await readTable('products',{select:'*',order:'created_at.desc,id.asc'},offset+'-'+(offset+size-1));
    result.push(...page);
    if(page.length<size) return result;
  }
  throw new Error('Límite de paginación alcanzado');
}

function uniqueProducts(rows, settings) {
  const groups = new Map();
  const weekly = new Set((settings.weekly_product_ids||[]).map(String));
  const weeklyActive = settings.black_friday_enabled===true &&
    settings.campaign_name==='Ofertas de la Semana' &&
    (!settings.campaign_end_at||Date.parse(settings.campaign_end_at)>Date.now());
  const score = p => (p.image_url?2:0)+(p.description?1:0)+(p.specifications?1:0);
  for(const p of rows) {
    if(!p||p.active===false||!p.id||!text(p.name)) continue;
    const brand=slug(p.brand), name=slug(p.name), sku=slug(p.sku||p.codigo||p.code), model=slug(p.model);
    const key=brand+'|'+(name?'name:'+name:sku?'sku:'+sku:'model:'+model);
    const previous=groups.get(key);
    if(!previous){groups.set(key,p);continue;}
    if(weeklyActive&&weekly.has(String(p.id))!==weekly.has(String(previous.id))){
      if(weekly.has(String(p.id)))groups.set(key,p);
      continue;
    }
    if(score(p)>score(previous))groups.set(key,p);
  }
  return [...groups.values()];
}

function publicPrice(p,settings) {
  // Coincide con app.js al abrir ?producto=ID: no aplica promociones
  // exclusivas de tarjetas semanales ni precios anteriores calculados.
  const retail=Number(p.price||0), wholesale=Number(p.wholesale_price??p.price??0);
  if(settings.display_price_mode==='wholesale')return wholesale;
  if(settings.display_price_mode==='live')return retail>0&&wholesale>0?Math.floor((retail+wholesale)/2):(retail||wholesale||0);
  return retail;
}

function photo(value) {
  if(typeof value!=='string'||!value.trim())return '';
  try {
    const url=new URL(value.trim(),SITE);
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password)return '';
    if(DISCARDED.has(url.pathname)||url.pathname.startsWith('/assets/fichas-tecnicas/'))return '';
    return url.href;
  } catch{return '';}
}

function photos(p) {
  const extras=Array.isArray(p.gallery_images)?p.gallery_images:Array.isArray(p.images)?p.images:[];
  const urls=[...new Set([p.image_url,...extras].map(photo).filter(Boolean))];
  // Priorizar JPEG/PNG explícitos; luego URLs sin extensión conocida.
  const score=u=>/\.(jpe?g|png)(?:$|[?#])/i.test(u)?0:/\.webp(?:$|[?#])/i.test(u)?2:1;
  return urls.sort((a,b)=>score(a)-score(b));
}

// Exclusiones temporales de Merchant Center; no afectan la tienda.
const MERCHANT_EXCLUDED = new Set(["f02b5340-3231-42ed-a806-a5db416e2be0","89989750-eb11-46a3-a863-8ef910d20daa","3738a3b3-962a-466a-acfb-a0dadd98888a","8300928e-5c90-4d5c-9970-d841706faa07"]);

function buildFeed(products,settings) {
  const lines=[HEADERS.join('\t')];
  const seen=new Set();
  for(const p of uniqueProducts(products,settings)) {
    if(MERCHANT_EXCLUDED.has(String(p.id).trim()))continue;
    const id=String(p.id).trim(), price=publicPrice(p,settings), images=photos(p);
    if(!id||seen.has(id)||!Number.isFinite(price)||price<=0||Math.round(price*100)<=0||!images.length)continue;
    seen.add(id);
    const title=shorten(p.name,150);
    const description=shorten(p.description||[p.name,p.brand,p.model].filter(Boolean).join(' · '),5000)||title;
    lines.push([id,title,description,inStock(p)?'in_stock':'out_of_stock','new',price.toFixed(2)+' USD',
      SITE+'/?producto='+encodeURIComponent(id),images[0],shorten(p.brand,100)||'JIMPORT',
      images.slice(1,11).join(','),shorten(p.category,250)||'VARIOS'].map(v=>String(v??'').replace(/[\t\r\n]/g,' ')).join('\t'));
  }
  if(lines.length===1) throw new Error('No hay productos válidos para publicar');
  return lines.join('\r\n')+'\r\n';
}

module.exports=async function handler(req,res) {
  if(!['GET','HEAD'].includes(req.method)){
    res.setHeader('Allow','GET, HEAD');
    return res.status(405).send('Method Not Allowed');
  }
  try {
    const [products,settings]=await Promise.all([
      readProducts(),
      readTable('jimport_store_settings',{select:'*',id:'eq.main'})
    ]);
    if(!settings.length)throw new Error('No existe configuración pública de precios');
    const csv=buildFeed(products,settings[0]);
    res.setHeader('Content-Type','text/tab-separated-values; charset=utf-8');
    res.setHeader('Content-Disposition','inline; filename="JIMPORT_GOOGLE.tsv"');
    res.setHeader('Cache-Control','public, s-maxage=300, max-age=0');
    if(req.method==='HEAD')return res.status(200).end();
    return res.status(200).send(csv);
  } catch(error) {
    console.error('JIMPORT Google catalog:',error.message);
    res.setHeader('Content-Type','text/plain; charset=utf-8');
    res.setHeader('Cache-Control','no-store');
    return res.status(503).send('Catálogo temporalmente no disponible. Intenta nuevamente.');
  }
};
