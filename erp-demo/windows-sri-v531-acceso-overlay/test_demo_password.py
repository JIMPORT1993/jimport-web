import tempfile,json
from server import Store
import roles
with tempfile.TemporaryDirectory() as t:
 s=Store(t);s.put(roles.KEY,json.dumps(roles.demo_seed()),0)
 a=roles.Accounts(s)
 assert a.initial['admin']=='12345'
 assert a.authenticate('admin','12345')[1]=='admin'
 before=s.get(roles.KEY)['value']
 a.change({'name':'admin'},{'name':'admin','role':'admin','active':True,'password':'testing-long-password'})
 assert a.authenticate('admin','testing-long-password')[1]=='admin'
 assert a.reset_admin()=='12345'
 assert a.authenticate('admin','12345')[1]=='admin'
 assert s.get(roles.KEY)['value']==before
 assert a.initial['vendedor']!='12345' and a.initial['contador']!='12345'
 print('PASS: admin DEMO fijo, restablecimiento, datos preservados y otros perfiles independientes')
