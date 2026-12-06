import io, unittest, hashlib
from unittest.mock import patch, MagicMock
from PIL import Image
import jimport_social as m

P={'id':'00000000-0000-4000-8000-000000000001','title':'UGREEN Cargador UNO 30W','description':'Cargador compacto','brand':'UGREEN','price':'30.00 USD','link':m.SITE+'/?producto=1','availability':'in stock','image_link':'https://example.invalid/photo.jpg'}
_b=io.BytesIO();Image.new('RGB',(1080,1350),'white').save(_b,'JPEG');JPEG=_b.getvalue()
class Fake(m.Worker):
    def __init__(self,fail=False):
        self.make_url='https://hook.us2.make.com/fake';self.make_key='fake'
        self.row={'product_id':P['id'],'facebook_status':'pending','instagram_status':'pending'}
        self.calls=[];self.fail=fail;self.base='https://example.invalid'; self.row.update(approved_at='now',approved_image_path='approved/'+P['id']+'/00000000-0000-4000-8000-000000000002.jpg',approved_caption='Texto aprobado',approved_price=P['price'],approved_hash=hashlib.sha256(JPEG).hexdigest())
    def rest(self,*args):return [dict(self.row)]
    def update(self,id,values,guard=''):
        self.calls.append(('update',dict(values)))
        self.row.update(values);return [dict(self.row)]
    def upload(self,*args):self.calls.append(('upload',));return 'https://example.invalid/published.jpg'
    def publish(self,*args):
        self.calls.append(('publish',))
        if self.fail:raise RuntimeError('timeout')
class Test(unittest.TestCase):
    def setUp(self):
        self.img=JPEG
    def test_render(self):
        result=Image.open(io.BytesIO(m.render(P,Image.open(io.BytesIO(self.img)))))
        self.assertEqual(result.size,(1080,1350));self.assertEqual(result.format,'JPEG')
    def test_render_never_prints_catalog_price(self):
        photo=Image.open(io.BytesIO(self.img))
        first=m.render(P,photo)
        changed=dict(P,price='999.99 USD')
        second=m.render(changed,photo)
        self.assertEqual(first,second)
    def test_queue(self):
        for fail,status in [(False,'published'),(True,'review')]:
            f=Fake(fail)
            with patch.object(m,'feed',return_value={P['id']:P}),patch.object(m,'http',return_value=self.img):
                if fail:
                    with self.assertRaises(RuntimeError):f.run()
                else:f.run()
                self.assertEqual(f.row['facebook_status'],status)
                self.assertEqual(f.row['instagram_status'],status)
                f.run()
            self.assertEqual(f.calls.count(('publish',)),1)
    def test_dry(self):
        f=Fake()
        with patch.object(m,'feed',return_value={P['id']:P}),patch.object(m,'http',return_value=self.img),patch.object(m.Path,'write_bytes',return_value=0):
            f.run(True)
        self.assertEqual(f.calls,[])
    def test_partial_status(self):
        f=Fake();f.row['instagram_status']='review'
        with patch.object(m,'feed',return_value={P['id']:P}):f.run()
        self.assertEqual(f.calls,[])
    def test_no_approval(self):
        f=Fake();f.row['approved_at']=None
        with patch.object(m,'feed',return_value={P['id']:P}):f.run()
        self.assertEqual(f.calls,[])
    def test_price_changed(self):
        f=Fake();f.row['approved_price']='99.00 USD'
        with patch.object(m,'feed',return_value={P['id']:P}):f.run()
        self.assertEqual(f.calls,[])
    def test_revoked_before_claim(self):
        f=Fake();f.update=MagicMock(return_value=[])
        with patch.object(m,'feed',return_value={P['id']:P}),patch.object(m,'http',return_value=self.img):f.run()
        self.assertEqual(f.calls,[])
    def test_modified_image(self):
        f=Fake()
        with patch.object(m,'feed',return_value={P['id']:P}),patch.object(m,'http',return_value=b'changed'):
            with self.assertRaises(RuntimeError):f.run()
        self.assertEqual(f.calls,[])
    def test_confirmation(self):
        for body in [b'Accepted',b'JIMPORT_PUBLICADO']:
            f=Fake()
            resp=MagicMock();resp.status=200;resp.read.return_value=body
            opener=MagicMock();opener.open.return_value.__enter__.return_value=resp
            with patch.object(m.urllib.request,'build_opener',return_value=opener):
                if body==b'Accepted':
                    with self.assertRaises(RuntimeError):m.Worker.publish(f,P,'https://example.invalid/real.jpg')
                else:m.Worker.publish(f,P,'https://example.invalid/real.jpg')
                req=opener.open.call_args.args[0]
                self.assertFalse(m.json.loads(req.data)['test'])
                self.assertEqual(req.get_header('X-make-apikey'),'fake')
    def test_bad_url(self):
        f=Fake();f.make_url='https://make.com.example.invalid/fake'
        with self.assertRaises(RuntimeError):f.check_make()
if __name__=='__main__':unittest.main()
