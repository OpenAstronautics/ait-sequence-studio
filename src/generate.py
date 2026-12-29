"""Prepare deterministic bilingual fixture content and strict character maps for offline use."""
import pathlib, json, zipfile, io, csv, base64, gzip, hashlib, codecs, shutil
import openpyxl as xl
out=pathlib.Path(__file__).resolve().parent
root=out.parent
sample=root/'示例工程'
sample.mkdir(exist_ok=True)
def b64(x):return base64.b64encode(x).decode()
def dumps(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'))
# Two-byte lookup, plus continuous four-byte GB18030 ranges. Strict round-trip only.
tables={}
for enc in ['gbk','gb2312','gb18030','big5']:
    m=bytearray()
    for a in range(129,255):
        for b in range(64,255):
            try:v=ord(bytes([a,b]).decode(enc))
            except UnicodeDecodeError:v=0
            m.extend(v.to_bytes(2,'little'))
    tables[enc]=b64(gzip.compress(m,mtime=0))
ranges=[]
for n in range(0x10000):
    if 0xd800<=n<=0xdfff:continue
    v=chr(n).encode('gb18030')
    if len(v)==4:
        a,b,c,d=v
        i=(((a-129)*10+b-48)*126+c-129)*10+d-48
        if not ranges or i!=ranges[-1][1]+1 or n!=ranges[-1][2]+i-ranges[-1][0]:ranges.append([i,i,n])
        else:ranges[-1][1]=i
ranges.append([189000,1237575,65536])
(out/'codecs.json').write_text(dumps({'tables':tables,'ranges':ranges}),encoding='utf8')
rows=[['检查项','通道','判据','备注'],
 ['采集初始化','SYS','READY','上电后'],['基准温度','T01','20 ± 2 °C','舱内'],['采样周期','TC-A','10 s','常规采集'],
 ['主路电压','V01','28 ± 1 V','主电源'],['温度上限','T02','35 °C','热端'],['温度下限','T03','−5 °C','冷端'],
 ['状态回读','BUS','ACK','主通道'],['备路自检','TC-B','PASS','切换前'],['通道切换','MUX','A → B','备通道'],
 ['稳定等待','SYS','60 s','计时'],['遥测回读','TM02','VALID','连续 3 帧'],['偏差检查','T04','≤ 1 °C','双路'],
 ['退出采集','TC-A','OFF','主路'],['复位确认','SYS','IDLE','结束']]
# The labels and words belong to these example files only.
other=[list(r) for r in rows]
other[3][2]='5 s'
other[5][2]='38 °C'
other.insert(7,['梯度校验','T02 / T03','≤ 3 °C','新增测点'])
other.pop(9)
other[11][3]='连续 5 帧'
files={}
project=dict(format='ait.sequence-project',version=1,files=[],comparisons=[])
def add(id,path,data,read):
    files[path]=data
    project['files'].append(dict(id=id,path=path,sha256=hashlib.sha256(data).hexdigest(),read=read))
def text(a,delim):
    s=io.StringIO(newline='')
    csv.writer(s,delimiter=delim,lineterminator='\r\n').writerows(a)
    return s.getvalue()
def delim(enc,sep,header=[1],bom=False):
    return dict(kind='delimited',encoding=enc,bom=bom,newline='CRLF',delimiter=sep,quote='"',headerRows=header)
add('base','基线/热控巡检.csv',text(rows,',').encode('gb18030'),delim('GB18030',','))
add('rev','修订/热控巡检.tsv',text(other,'\t').encode('utf-8-sig'),delim('UTF-8','\t',bom=True))
book=xl.Workbook()
book.active.title='说明'
book.active['A1']='概念演示用合成数据。完整内容见第二张工作表。'
s=book.create_sheet('巡检记录')
s.append(['热控巡检  ·  合成示例'])
s.append([])
for r in rows:s.append(r)
s['C4']='INIT'
buf=io.BytesIO()
book.save(buf)
add('workbook','基线/热控巡检.xlsx',buf.getvalue(),dict(kind='xlsx',sheet='巡检记录',headerRows=[3]))
add('free','自由格式/自定义表头.csv',text([['名称','值','值','','Note'],['自造词_X','001','10','','first, line\r\n第二行'],['Demo','002','20','尾列','OK']],',').encode('gbk'),delim('GBK',','))
add('log','自由格式/采样日志.txt','001  初始化 / Ready\r\n002  A-1  采样完成\r\n003  状态 = 正常\r\n'.encode('utf-16'),dict(kind='text',encoding='UTF-16 LE',bom=True,newline='CRLF'))
for id,l,r in [('inspection','base','rev'),('sheets','workbook','base')]:
    project['comparisons'].append(dict(id=id,left=l,right=r,rows='ordered',columns='position'))
files['热控联试.aitseqproj']=json.dumps(project,indent=2,ensure_ascii=False).encode()
with zipfile.ZipFile(root/'热控联试.zip','w',zipfile.ZIP_DEFLATED) as z:
    for p,b in files.items():
        f=sample/p
        f.parent.mkdir(exist_ok=True,parents=True)
        f.write_bytes(b)
        z.writestr(p,b)
(out/'sample.json').write_text(dumps({p:b64(v) for p,v in files.items()}),encoding='utf8')
