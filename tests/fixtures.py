import datetime
def d(n): return (datetime.date.today()+datetime.timedelta(days=n)).isoformat()
def T(i,x,s=0,p=1,dd=1,due=None):
    t={"id":i,"x":x,"s":s,"p":p,"d":dd}
    if s==2:t["g"]=1
    if due:t["due"]=due
    return t
def save(theme="evergreen",n=5):
    names=["Algorithms","Databases","Networks","Operating Systems","Capstone","Probability","ODE","Japanese","Software Eng","Computer Org","Physics","Ethics"]
    cs=[]
    for i in range(n):
        cs.append({"id":f"c{i}","n":names[i],"t":[],"k":i%5,"z":i})
    cs[0]["t"]=[T(f"a{j}",f"Sheet {j}",2,1,j%3) for j in range(5)]
    cs[1]["t"]=[T("b0","Intro to SQL",2),T("b1","ER diagrams",2,0,0),T("b2","Normal forms worksheet",1,2,1,d(0)),T("b3","Indexing lab",0,1,1,d(2)),T("b4","Transactions quiz",0,0,2,d(-2)),T("b5","Midterm review",0,2,2)]
    if n>2: cs[2]["t"]=[T(f"n{j}",f"Lab {j}",0,1,j%3) for j in range(4)]
    return {"c":cs,"xp":130,"name":"Omar","theme":theme,"days":[],"cal":[],"lz":"c1","final":{"defeated":False,"at":None},
            "rm":{"n":[{"id":"b%d"%j,"x":j*300,"y":0} for j in range(6)],"e":[["b0","b1"],["b1","b2"],["b2","b3"],["b3","b4"],["b4","b5"],["b1","b4"]]},
            "char":{"id":"warrior","v":0}}
