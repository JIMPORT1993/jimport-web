import io, unittest, tempfile
from pathlib import Path
from unittest.mock import patch
from PIL import Image
import jimport_social as m

P={'id':'00000000-0000-4000-8000-000000000001','title':'UGREEN Cargador UNO 30W','description':'Cargador compacto','brand':'UGREEN','price':'30.00 USD','link':m.SITE+'/?producto=1','availability':'in stock','image_link':'https://example.invalid/photo.jpg'}
class Fake(m.Worker):
    def __init__(self,fail=False):
        self.page=self.ig=self.fb_token=self.ig_token='configured'
        self.row={'product_id':P['id'],'facebook_status':'pending','instagram_status':'pending'}
        self.calls=[];self.fail=fail
    def rest(self,*args):return [dict(self.row)]
    def update(self,id,values,guard=''):
        self.calls.append(('update',dict(values)))
        self.row.update(values);return [dict(self.row)]
    def upload(self,*args):self.calls.append(('upload',));return 'https://example.invalid/published.jpg'
    def publish(self,channel,*args):
        self.calls.append(('publish',channel))
        if channel=='instagram' and self.fail:raise RuntimeError('HTTP 400')
        return channel+'-id'
class Test(unittest.TestCase):
    def setUp(self):
        b=io.BytesIO();Image.new('RGB',(500,200),'white').save(b,'JPEG');self.img=b.getvalue()
    def test_render(self):
        result=Image.open(io.BytesIO(m.render(P,Image.open(io.BytesIO(self.img)))))
        self.assertEqual(result.size,(1080,1350));self.assertEqual(result.format,'JPEG')
    def test_queue_and_no_duplicate(self):
        f=Fake(fail=True)
        with patch.object(m,'feed',return_value={P['id']:P}),patch.object(m,'http',return_value=self.img):
            f.run()
            self.assertEqual(f.row['facebook_status'],'published')
            self.assertEqual(f.row['instagram_status'],'review')
            f.run()
        self.assertEqual(f.calls.count(('publish','facebook')),1)
        self.assertEqual(f.calls.count(('publish','instagram')),1)
    def test_dry_run(self):
        f=Fake()
        with tempfile.TemporaryDirectory() as t,patch.object(m,'feed',return_value={P['id']:P}),patch.object(m,'http',return_value=self.img),patch.object(m.Path,'write_bytes',return_value=0):
            f.run(True)
        self.assertEqual(f.calls,[])
    def test_not_visible(self):
        f=Fake()
        with patch.object(m,'feed',return_value={}):
            f.run()
        self.assertEqual(f.calls,[])
if __name__=='__main__':unittest.main()
