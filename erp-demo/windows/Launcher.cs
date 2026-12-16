// JIMPORT ERP DEMO launcher for Windows. No external dependencies.
// Compiled on the user's Windows PC by the built-in .NET Framework C# compiler.
using System;
using System.IO;
using System.Reflection;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Diagnostics;
using System.Threading;
using System.Windows.Forms;

class Launcher {
    const int Port = 17843;
    const string Url = "http://127.0.0.1:17843/";
    const string Marker = "JIMPORT_ERP_DEMO_LOCAL_1";
    static byte[] Html;
    static readonly Semaphore Slots = new Semaphore(8,8);
    [STAThread]
    static void Main() {
      try {
        using (Stream stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("Jimport.Index")) {
          if(stream == null) throw new Exception("No se encontró la interfaz incluida.");
          using (MemoryStream buffer = new MemoryStream()) { stream.CopyTo(buffer); Html=buffer.ToArray(); }
        }
        TcpListener listener = new TcpListener(IPAddress.Loopback, Port);
        try { listener.Start(); }
        catch (SocketException) {
          if (IsExisting()) { OpenWindow(); return; }
          throw new Exception("El puerto local 17843 está ocupado por otro programa. Ciérralo antes de abrir JIMPORT.");
        }
        Console.Title="JIMPORT ERP DEMO - servidor local";
        Console.WriteLine("JIMPORT ERP DEMO | Solo datos ficticios\nAbre "+Url+"\nMantén esta ventana abierta. Para cerrar el servidor: Ctrl+C.\nLos registros permanecen en el perfil del navegador.");
        OpenWindow();
        while (true) {
          TcpClient client=listener.AcceptTcpClient();
          if (!Slots.WaitOne(0)) { client.Close(); continue; }
          ThreadPool.QueueUserWorkItem(delegate { try { Handle(client); } catch { } finally { client.Close(); Slots.Release(); } });
        }
      } catch(Exception e) {
        MessageBox.Show(e.Message,"JIMPORT ERP - error",MessageBoxButtons.OK,MessageBoxIcon.Error);
      }
    }
    static bool IsExisting() {
      try {
        HttpWebRequest req=(HttpWebRequest)WebRequest.Create(Url+"health");
        req.Proxy=null; req.Timeout=1500; req.ReadWriteTimeout=1500;
        using(WebResponse response=req.GetResponse())
        using(StreamReader reader=new StreamReader(response.GetResponseStream())) return reader.ReadToEnd()==Marker;
      } catch { return false; }
    }
    static void OpenWindow() {
      string[] dirs={Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)};
      string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"JIMPORT ERP DEMO","Perfil");
      Directory.CreateDirectory(profile);
      foreach (string dir in dirs) {
        if(String.IsNullOrEmpty(dir))continue;
        string exe=Path.Combine(dir,"Microsoft","Edge","Application","msedge.exe");
        if(File.Exists(exe)) {
          Process.Start(new ProcessStartInfo(exe,"--app="+Url+" --user-data-dir=\""+profile+"\" --no-first-run"){UseShellExecute=false});
          return;
        }
      }
      Process.Start(new ProcessStartInfo(Url){UseShellExecute=true});
    }
    static string ReadHeader(NetworkStream stream) {
      byte[] buffer=new byte[8192]; int pos=0;
      while(pos<buffer.Length) {
        int value=stream.ReadByte(); if(value<0)break;
        buffer[pos++]=(byte)value;
        if(pos>=4 && buffer[pos-4]==13 && buffer[pos-3]==10 && buffer[pos-2]==13 && buffer[pos-1]==10) return Encoding.ASCII.GetString(buffer,0,pos);
      }
      return null;
    }
    static void Handle(TcpClient client) {
      client.ReceiveTimeout=3000;client.SendTimeout=3000;
      using(NetworkStream stream=client.GetStream()) {
        string header=ReadHeader(stream);if(header==null)return;
        string[] lines=header.Split(new string[]{"\r\n"},StringSplitOptions.None);
        string[] request=lines[0].Split(' ');
        if(request.Length!=3){Reply(stream,400,"text/plain",Encoding.UTF8.GetBytes("Bad request"),false);return;}
        string host=null;
        foreach(string line in lines){if(line.StartsWith("Host:",StringComparison.OrdinalIgnoreCase)){if(host!=null){Reply(stream,400,"text/plain",new byte[0],false);return;}host=line.Substring(5).Trim();}}
        if(host!="127.0.0.1:"+Port){Reply(stream,403,"text/plain",Encoding.UTF8.GetBytes("Solo localhost"),false);return;}
        bool head=request[0]=="HEAD";
        if(request[0]!="GET"&&!head){Reply(stream,405,"text/plain",new byte[0],false);return;}
        string path=request[1];
        if(path=="/"||path=="/index.html"){Reply(stream,200,"text/html; charset=utf-8",Html,head);return;}
        if(path=="/health"){Reply(stream,200,"text/plain; charset=utf-8",Encoding.UTF8.GetBytes(Marker),head);return;}
        Reply(stream,404,"text/plain; charset=utf-8",new byte[0],head);
      }
    }
    static void Reply(NetworkStream stream,int status,string type,byte[] body,bool head) {
      string reason=status==200?"OK":status==400?"Bad Request":status==403?"Forbidden":status==405?"Method Not Allowed":"Not Found";
      string headers="HTTP/1.1 "+status+" "+reason+"\r\nContent-Type: "+type+"\r\nContent-Length: "+body.Length+"\r\nConnection: close\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nX-Frame-Options: DENY\r\nPermissions-Policy: camera=(self), microphone=()\r\n\r\n";
      byte[] bytes=Encoding.ASCII.GetBytes(headers); stream.Write(bytes,0,bytes.Length); if(!head)stream.Write(body,0,body.Length);
    }
}
