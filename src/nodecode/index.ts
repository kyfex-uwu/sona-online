import Card, {getVictim} from "../Card.js";
import type Game from "../Game.js";
import {Side, Stat, statTernary} from "../consts.js";
import {TurnState} from "../GameStates.js";

function o<T>(v:T){return v}

type ValTypeSingle = `unknown${"a"|"b"|'c'|'d'|'e'|'f'|'g'|'h'}`|"number"|"boolean"|"card"|"string"|"side"|"stat";
type ValTypeSingleActual<T extends ValTypeSingle> =
    T extends "number" ? number :
    T extends "boolean" ? boolean :
    T extends "card" ? Card :
    T extends "string" ? string :
    T extends "side" ? Side :
    T extends "stat" ? Stat :
    never;
type ValType = `${ValTypeSingle}${"?"|""}${"[]"|""}`
type Typeof<T extends ValType> = T extends ValType ? (
    T extends `${any}?${any}` ? (
        T extends `${any}?mutable${any}` ? (
            T extends `${infer R extends ValTypeSingle}?mutable[]` ? (
                (()=>ValTypeSingleActual<R>|undefined)[]
                ) : T extends `${infer R extends ValTypeSingle}?mutable` ? (
                (()=>ValTypeSingleActual<R>|undefined)
                ) : never
            ) : (
            T extends `${infer R extends ValTypeSingle}?[]` ? (
                (ValTypeSingleActual<R>|undefined)[]
                ) : T extends `${infer R extends ValTypeSingle}?` ? (
                (ValTypeSingleActual<R>|undefined)
                ) : never
            )
        ) : (
        T extends `${any}mutable${any}` ? (
            T extends `${infer R extends ValTypeSingle}mutable[]` ? (
                (()=>ValTypeSingleActual<R>)[]
                ) : T extends `${infer R extends ValTypeSingle}mutable` ? (
                (()=>ValTypeSingleActual<R>)
                ) : never
            ) : (
            T extends `${infer R extends ValTypeSingle}[]` ? (
                (ValTypeSingleActual<R>)[]
                ) : T extends `${infer R extends ValTypeSingle}` ? (
                (ValTypeSingleActual<R>)
                ) : never
            )
        )
    ) : never;

type Connection<T extends ValType, K extends string=string> =
    {node:CodeNode<any, {[k2 in K]:T}>, outKey:K}

enum CodeNodeCommand{
    VALUE,
    CAST,
    TERNARY,
    NOT,
    MATH,
    COMPARE,
    LOGIC,
    RANDOM,
    TRANSFORMATION_START,
    TRANSFORMATION_END_MAP,
    TRANSFORMATION_END_FILTER,
    SORT_START,
    SORT_END,
    ARRAY_LENGTH,
    ARRAY_GET,
    CPU_CARDS,
    PLAYER_HAND,
    ACTIONS_LEFT,
    CARD_STAT,
    IS_UNDEFINED,
}
class CodeNode<Inputs extends {[k:string]:ValType}={[k:string]:ValType}, Outputs extends {[k:string]:ValType}={[k:string]:ValType}>{
    public readonly inputs: {[k in keyof Inputs]:{type:Inputs[k], connection:undefined|Connection<Inputs[k]>}};
    public readonly outputs;
    private readonly callFunc;
    public nElement?:CodeNodeHolder;
    private serializationData: [CodeNodeCommand, string[]];
    constructor(serializationData:[CodeNodeCommand, string[]], inputs:Inputs,outputs:Outputs, callFunc:(inputs:{[k in keyof Inputs]: (optRunId?:number)=>Typeof<Inputs[k]>}, runId:number)=>
        {[k in keyof Outputs]: Typeof<Outputs[k]>}){
        this.inputs = ({} as unknown as undefined)!;
        for(const key in inputs)
            this.inputs[key] = {type:inputs[key], connection:undefined};
        this.outputs=outputs;
        this.callFunc=callFunc;

        this.serializationData=serializationData;
    }
    call(runId=Math.random()){
        const param:{[k in keyof Inputs]: (optRunId?:number)=>Typeof<Inputs[k]>} = ({} as unknown as undefined)!;
        for(const key in this.inputs){
            const connection = this.inputs[key].connection;
            if(connection === undefined)
                throw new Error("Disconnected input "+key);

            param[key] = (optRunId)=>connection.node.call(optRunId ?? runId)[connection.outKey]!;
        }
        return this.callFunc(param, runId);
    }
    connect<I extends keyof Inputs, K extends string=string>(node:CodeNode<any, {[k in K]:Inputs[I]}>, outKey:K, input:I){
        this.inputs[input].connection = {node,outKey};
        return this;
    }
    disconnect(input:keyof Inputs){
        this.inputs[input].connection = undefined;
        return this;
    }
}

const nodes = {
    value:<T extends ValType>(type:T, value:Typeof<T>)=>new CodeNode([CodeNodeCommand.VALUE,[JSON.stringify(value)]],
        {},{value:type},()=>o({value})),
    cast:<Old extends ValType, New extends ValType>(oldType:Old, newType:New)=>
        new CodeNode([CodeNodeCommand.CAST,[]],{value:oldType}, {result:newType},
            ({value})=>o({result:value() as unknown as Typeof<New>})),
    isUndefined:<T extends `${ValTypeSingle}?`>(type:T)=>new CodeNode([CodeNodeCommand.IS_UNDEFINED, []],
        {value:type}, {isUndefined:"boolean"}, ({value})=>o({isUndefined:value() === undefined})),

    ternary:(type:ValType)=>new CodeNode([CodeNodeCommand.TERNARY, []],
        {trueValue:type, falseValue:type, boolean:"boolean"}, {result:type},
        ({trueValue,falseValue,boolean})=>o({result:boolean()?trueValue():falseValue()})),
    not:()=>new CodeNode([CodeNodeCommand.NOT,[]],
        {value:"boolean"},{result:"boolean"},({value})=>o({result:!value()})),

    math:(type:"add"|"subtract"|"multiply"|"divide")=>new CodeNode(
        [CodeNodeCommand.MATH, [type]], {a:"number",b:"number"},{result:"number"},
        ({
            add:({a,b})=>o({result:a()+b()}),
            subtract:({a,b})=>o({result:a()-b()}),
            multiply:({a,b})=>o({result:a()*b()}),
            divide:({a,b})=>o({result:a()/b()}),
        } satisfies {[k in typeof type]:(data:{a:()=>number, b:()=>number})=>{result:number}})[type]),
    compare:(type:"greater"|"less"|"greaterE"|"lessE")=>new CodeNode(
        [CodeNodeCommand.COMPARE, [type]], {a:"number",b:"number"},{result:"boolean"},
        ({
            greater:({a,b})=>o({result:a()>b()}),
            less:({a,b})=>o({result:a()<b()}),
            greaterE:({a,b})=>o({result:a()>=b()}),
            lessE:({a,b})=>o({result:a()<=b()}),
        } satisfies {[k in typeof type]:(data:{a:()=>number, b:()=>number})=>{result:boolean}})[type]),
    logic:(type:"and"|"or"|"xor")=>new CodeNode(
        [CodeNodeCommand.LOGIC, [type]], {a:"boolean",b:"boolean"},{result:"boolean"},
        ({
            and:({a,b})=>o({result:a()&&b()}),
            or:({a,b})=>o({result:a()||b()}),
            xor:({a,b})=>o({result:a()!==b()}),
        } satisfies {[k in typeof type]:(data:{a:()=>boolean, b:()=>boolean})=>{result:boolean}})[type]),

    random:()=>{
        let currentId=0;
        let currentRand=0;
        return new CodeNode([CodeNodeCommand.RANDOM, []], {min:"number",max:"number",step:"number"},{result:"number"},
            ({min,max,step}, runId)=>{
                if(currentId!==runId){
                    currentId=runId;
                    currentRand=Math.random();
                }
                const [stepC, minC] = [step(), min()];
                return {result:Math.floor(currentRand*((max()-minC)/stepC))*stepC+minC};
            });
    },

    transformationStart:<T extends `${ValTypeSingle}${"?"|""}`>(type:T, itemGetter:()=>Typeof<T>, id:string)=>
        new CodeNode([CodeNodeCommand.TRANSFORMATION_START, [id]], {},{item:type},()=>o({item:itemGetter()})),
    transformationEndMap:<Tf extends `${ValTypeSingle}${"?"|""}`, Og extends `${ValTypeSingle}${"?"|""}`>(origType:Og, tfType:Tf, setItem:(item:Typeof<Og>)=>void, id:string)=>
        new CodeNode([CodeNodeCommand.TRANSFORMATION_END_MAP, [id]],
            {value:tfType, list:`${origType}[]`},{mappedList:`${tfType}[]`},({value, list})=>{
            const toReturn = new Array<Typeof<Tf>>();
            for(const val of list()){
                setItem(val as Typeof<Og>);
                toReturn.push(value(Math.random()))
            }
            return {mappedList:toReturn as unknown as Typeof<`${Tf}[]`>};
        }),
    transformationEndFilter:<T extends `${ValTypeSingle}${"?"|""}`>(origType:T, setItem:(item:Typeof<T>)=>void, id:string)=>
        new CodeNode([CodeNodeCommand.TRANSFORMATION_END_FILTER, [id]],
            {value:"boolean", list:`${origType}[]`},{filteredList:`${origType}[]`},({value, list})=>{
            const toReturn = new Array<Typeof<T>>();
            for(const val of list()){
                setItem(val as Typeof<T>);
                if(value(Math.random())) toReturn.push(val as Typeof<T>);
            }
            return {filteredList:toReturn as unknown as Typeof<`${T}[]`>};
        }),

    sortStart:<T extends `${ValTypeSingle}${"?"|""}`>(type:T, itemGetter:()=>{a:Typeof<T>,b:Typeof<T>}, id:string)=>
        new CodeNode([CodeNodeCommand.SORT_START, [id]], {},{a:type, b:type}, ()=>itemGetter()),
    sortEnd:<T extends `${ValTypeSingle}${"?"|""}`>(origType:T, setItem:(a:Typeof<T>,b:Typeof<T>)=>void, id:string)=>
        new CodeNode([CodeNodeCommand.SORT_END, [id]],
            {value:"number", list:`${origType}[]`},{sortedList:`${origType}[]`},({value, list})=>{
            return {sortedList:list().toSorted((a,b)=>{
                    setItem(a as Typeof<T>, b as Typeof<T>);
                    return value(Math.random());
                }) as unknown as Typeof<`${T}[]`>};
        }),

    arrayLength:<T extends `${ValTypeSingle}${"?"|""}`>(type:T)=>
        new CodeNode([CodeNodeCommand.ARRAY_LENGTH,[]],
            {list:`${type}[]`},{length:"number"},({list})=>o({length:list().length})),
    arrayGet:<T extends `${ValTypeSingle}${"?"|""}`>(type:T)=>
        new CodeNode([CodeNodeCommand.ARRAY_GET,[]],
            {list:`${type}[]`, index:"number"}, {value:type}, ({list, index})=> {
            let i = index();
            const l=list() as Array<Typeof<T>>;
            if(i<0) i=(l.length-(-i%l.length))%l.length;
            return { value: l[i] as Typeof<T> };
        }),

    actionsLeft:(game:Game)=>new CodeNode([CodeNodeCommand.ACTIONS_LEFT,[]],
        {side:"side"},{actionsLeft:"number"},({side})=>
            o({actionsLeft:game.state instanceof TurnState ? (game.state.turn === side() ? game.state.actionsLeft : 0) : 0})),
    cpuCards:(which:"hand"|"deck"|"runaway", game:Game)=>new CodeNode(
        [CodeNodeCommand.CPU_CARDS, [which]],{}, {cards:"card[]"},
        ({
            hand:()=>o({cards:game.handB}),
            deck:()=>o({cards:game.deckB}),
            runaway:()=>o({cards:game.runawayB}),
        } satisfies {[k in typeof which]:()=>{cards:Card[]}})[which]),
    playerHand:(game:Game)=>new CodeNode([CodeNodeCommand.PLAYER_HAND, []],
        {}, {cards:"card[]"}, ()=>o({cards:game.handA})),
    cardStat:(game:Game)=>new CodeNode([CodeNodeCommand.CARD_STAT, []],
        {card:"card", stat:"stat"}, {value:"number?"}, ({card,stat})=>o({value:card().stat(stat())})),
};
let arrayDoerID=0;
function createFilter<T extends `${ValTypeSingle}${"?"|""}`>(type:T){
    let ref:Typeof<T>;
    const newId=arrayDoerID++;
    return {
        start:nodes.transformationStart(type,() => ref, newId.toString(36)),
        end:nodes.transformationEndFilter(type, (v:Typeof<T>) => { ref=v; }, newId.toString(36))
    };
}
function createMap<Og extends `${ValTypeSingle}${"?"|""}`, Tf extends `${ValTypeSingle}${"?"|""}`>(type:Og, mappedType:Tf){
    let ref:Typeof<Og>;
    const newId=arrayDoerID++;
    return {
        start:nodes.transformationStart(type,() => ref, newId.toString(36)),
        end:nodes.transformationEndMap(type, mappedType, (v:Typeof<Og>) => { ref=v; }, newId.toString(36))
    };
}
function createSort<T extends `${ValTypeSingle}${"?"|""}`>(type:T){
    let ref:{a:Typeof<T>, b:Typeof<T>};
    const newId=arrayDoerID++;
    return {
        start:nodes.sortStart(type,() => ref, newId.toString(36)),
        end:nodes.sortEnd(type, (a:Typeof<T>, b:Typeof<T>) => { ref={a,b}; }, newId.toString(36))
    };
}

const canvas:HTMLCanvasElement = document.getElementById("canvas") as HTMLCanvasElement;
function changeSize(){
    canvas.width = window.innerWidth;
    canvas.height=window.innerHeight;
}
changeSize();
window.addEventListener("resize", changeSize);

const ctx = canvas.getContext("2d")!;
const camera = {
    x:window.innerWidth/-2,
    y:window.innerHeight/-2,
    scale:1,
};
const mouse = {
    rx:0,
    ry:0,
    rdx:0,
    rdy:0,

    get x(){ return (mouse.rx+camera.x)/camera.scale; },
    get y(){ return (mouse.ry+camera.y)/camera.scale; },
    get dx(){ return mouse.rdx/camera.scale; },
    get dy(){ return mouse.rdy/camera.scale; },

};
canvas.addEventListener("mousemove", e=>{
    mouse.rdx=mouse.rx-(mouse.rx=e.offsetX);
    mouse.rdy=mouse.ry-(mouse.ry=e.offsetY);
});
canvas.addEventListener("mouseup", e=>{
    root.mouseUp(e.offsetX/camera.scale+camera.x, e.offsetY*camera.scale+camera.y);
});
canvas.addEventListener("mousedown", e=>{
    root.mouseDown(e.offsetX/camera.scale+camera.x, e.offsetY*camera.scale+camera.y);
});
canvas.addEventListener("wheel", e=>{
    root.scroll(e.deltaY);
})
canvas.addEventListener("contextmenu", e=>{
    root.context();
    e.stopPropagation();
    e.preventDefault();
})
const elements:NElement[]=[];

abstract class NElement{
    public x;
    public y;
    public parentEl:NElement|undefined=undefined;
    public children:Array<NElement> = [];
    public z=0;
    constructor(x:number,y:number){
        this.x=x;
        this.y=y;
    }

    render(){
        for(let i=this.children.length-1;i>=0;i--){
            ctx.save();
            ctx.translate(this.children[i]!.x, this.children[i]!.y);
            this.children[i]!.render();
            ctx.restore();
        }
    }
    cursor(x:number, y:number):string|void{
        for(const child of this.children){
            const maybeCursor = child.cursor(x-child.x, y-child.y);
            if(maybeCursor) return maybeCursor;
        }
    }
    mouseDown(x:number, y:number){
        for(const child of this.children){
            if(child.mouseDown(x-child.x, y-child.y)) return true;
        }
        return false;
    }
    mouseUp(x:number, y:number){
        for(const child of this.children){
            if(child.mouseUp(x-child.x, y-child.y)) return true;
        }
        return false;
    }
    scroll(dist:number){
        for(const child of this.children){
            if(child.scroll(dist)) return true;
        }
        return false;
    }

    parent(parent:NElement|undefined){
        this.parentEl?.children.splice(this.parentEl?.children.indexOf(this) ?? Infinity, 1);
        this.parentEl=parent;
        parent?.children.push(this);
        parent?.children.sort((a,b)=>b.z-a.z);
    }
    context(){
        for(const child of this.children){
            if(child.context()) return true;
        }
        return false;
    }
}

// class NodeWire extends NElement{
//     constructor(x:number,y:number, parent:CodeNodeHolder, key:{input:keyof}){
//         super(x,y);
//         this.parent(parent);
//     }
// }

function camelToReadable(str:string){
    return str.match(/([A-Z]|^)[^A-Z]*/g)?.map(v=>v.slice(0,1).toUpperCase()+v.slice(1)).join(" ") ?? str;
}
function distTo(x1:number,y1:number,x2:number,y2:number){
    return Math.sqrt((x1-x2)**2+(y1-y2)**2);
}

let codeNodeHolders:CodeNodeHolder[] = [];
const typeColors:{[k in ValTypeSingle]:string}={
    unknowna:"#767578",
    unknownb:"#767578",
    unknownc:"#767578",
    unknownd:"#767578",
    unknowne:"#767578",
    unknownf:"#767578",
    unknowng:"#767578",
    unknownh:"#767578",
    number:"#ff3714",
    boolean:"#1482ff",
    card:"#ffcc26",
    string:"#00ff15",
    side:"#f1855f",
    stat:"#29cda5",
};
class CodeNodeHolder extends NElement{
    public node:CodeNode=undefined!;
    private readonly nodeCreator:(data:{[k in ('a'|'b'|'c'|'d'|'e'|'f'|'g'|'h')]:ValType})=>CodeNode;
    private name: string;
    private dragging: [number,number]|false=false;
    private connectData: ["input"|"output",string]|undefined;
    constructor(x:number, y:number, node:(data:{[k in ('a'|'b'|'c'|'d'|'e'|'f'|'g'|'h')]:ValType})=>CodeNode, name:string){
        super(x,y);
        this.nodeCreator=node;
        this.defineNode({});
        this.name=name;
        codeNodeHolders.push(this);
    }
    render(){
        if(this.dragging){
            this.x=mouse.x-this.dragging[0];
            this.y=mouse.y-this.dragging[1];
        }

        const height = this.getHeight();
        const width=this.getWidth();
        ctx.lineCap="round";
        ctx.beginPath();
        ctx.roundRect(0,0,
            width,height,
            8);
        ctx.fillStyle="#ddd";
        ctx.shadowBlur=15*camera.scale;
        ctx.shadowColor="#888";
        ctx.fill();

        ctx.fillStyle="#bbb";
        ctx.shadowBlur=0;
        ctx.beginPath();
        ctx.roundRect(0,0,width,25,[8,8,0,0]);
        ctx.fill();

        ctx.beginPath();
        ctx.roundRect(0,0,
            width,height,
            8);
        ctx.strokeStyle="#666";
        ctx.lineWidth=1;
        ctx.stroke();

        ctx.fillStyle="#666";
        ctx.textAlign="center";
        ctx.font="18px sans-serif";
        ctx.fillText(this.name, width/2,20);

        let y=40;
        ctx.font="15px sans-serif";
        ctx.textAlign="left";
        ctx.textBaseline="middle";
        ctx.lineWidth=6;
        for(const input in this.node.inputs){
            const port = this.node.inputs[input]!;
            ctx.beginPath();
            ctx.ellipse(0,y,5,5, 0, 0, 7);
            ctx.fillStyle=typeColors[this.node.inputs[input]!.type.replaceAll(/[\[\]\?]/g,"") as ValTypeSingle]!;
            ctx.fill();
            ctx.fillStyle="#666";
            ctx.fillText(camelToReadable(input), 10, y);

            if(port.connection){
                const otherHeight = port.connection.node.nElement?.outputPort(port.connection.outKey)
                if(otherHeight!==undefined){
                    ctx.beginPath();
                    ctx.strokeStyle=typeColors[this.node.inputs[input]!.type.replaceAll(/[\[\]\?]/g,"") as ValTypeSingle]!;
                    ctx.moveTo(0,y);
                    ctx.lineTo(port.connection.node.nElement!.x-this.x+port.connection.node.nElement!.getWidth(),
                        port.connection.node.nElement!.y+otherHeight-this.y);
                    ctx.stroke();
                }
            }

            y+=20;
        }
        y=40;
        ctx.textAlign="right";
        for(const output in this.node.outputs){
            ctx.beginPath();
            ctx.ellipse(width,y,5,5, 0, 0, 7);
            ctx.fillStyle=typeColors[this.node.outputs[output]!.replaceAll(/[\[\]\?]/g,"") as ValTypeSingle]!;
            ctx.fill();
            ctx.fillStyle="#666";
            ctx.fillText(camelToReadable(output), width-10, y);
            y+=20;
        }

        if(this.connectData){
            ctx.beginPath();
            ctx.strokeStyle=typeColors[this.connectData[0]==="input"?
                this.node.inputs[this.connectData[1]]!.type.replaceAll(/[\[\]\?]/g,"") as ValTypeSingle :
                this.node.outputs[this.connectData[1]]!.replaceAll(/[\[\]\?]/g,"") as ValTypeSingle]!;
            ctx.lineWidth=6;
            let dest = this.getNearestPort()?.[2] ?? [mouse.x-this.x, mouse.y-this.y] satisfies [number,number];

            ctx.moveTo(dest[0],dest[1]);
            if(this.connectData[0] === "input"){
                ctx.lineTo(0, this.inputPort(this.connectData[1])??0);
            }else{
                ctx.lineTo(width, this.outputPort(this.connectData[1])??0);
            }
            ctx.stroke();
        }

        super.render();
    }
    cursor(x:number, y:number){
        const width = this.getWidth();
        if(x>0 && x<width && y>0 && y < 25) return "grab";

        let yH=40;
        for(const input in this.node.inputs){
            distTo(x, y, 0, yH)
            if(distTo(x, y, 0, yH)<5) return "crosshair";
            yH+=20;
        }
        yH=40;
        for(const output in this.node.outputs){
            if(distTo(x, y, width, yH)<5) return "crosshair";
            yH+=20;
        }

        return;
    }
    mouseDown(x:number, y:number){
        const width = this.getWidth();
        if(x>0 && x<width && y>0 && y < 25) {
            this.dragging=[x,y];
            return true;
        }
        let yH=40;
        for(const input in this.node.inputs){
            if(distTo(x, y, 0, yH)<5) {
                this.connectData=["input", input];
                return true;
            }
            yH+=20;
        }
        yH=40;
        for(const output in this.node.outputs){
            if(distTo(x, y, width, yH)<5) {
                this.connectData=["output", output];
                return true;
            }
            yH+=20;
        }
        return false;
    }
    mouseUp(x:number, y:number){
        const port = this.getNearestPort();
        if(port){
            if(this.connectData![0]==="input"){
                this.node.connect(port[0].node, port[1], this.connectData![1]);
                this.connected(this.connectData![1], "input");
                port[0].connected(port[1], "output");
            }else{
                port[0].node.connect(this.node, this.connectData![1], port[1]);
                this.connected(this.connectData![1], "output");
                port[0].connected(port[1], "input");
            }
        }

        this.dragging=false;
        this.connectData=undefined;
        return false;
    }
    connected(key:string, type:"input"|"output"){
        if(type==="input"){
            if(this.node.inputs[key]?.type.slice(0,"unknown".length) === "unknown"){
                // this.
            }
        }else{

        }
    }

    inputPort(name:string){
        let y=40;
        for(const input in this.node.inputs){
            if(input === name) return y;
            y+=20;
        }
    }
    outputPort(name:string){
        let y=40;
        for(const output in this.node.outputs){
            if(output === name) return y;
            y+=20;
        }
    }
    getHeight(){
        return 40+Math.max(Object.keys(this.node.inputs).length, Object.keys(this.node.outputs).length)*20;
    }
    getWidth(){
        ctx.save();
        ctx.font="15px sans-serif";
        const toReturn = Object.keys(this.node.inputs).map(v=>ctx.measureText(v).width)
            .reduce((a,c)=>Math.max(a,c),0) +
            Object.keys(this.node.outputs).map(v=>ctx.measureText(v).width)
                .reduce((a,c)=>Math.max(a,c),0);
        ctx.font="18px sans-serif";
        const titleWidth = ctx.measureText(this.name).width;
        ctx.restore();
        return Math.max(toReturn + 40, titleWidth+40);
    }
    getNearestPort():[CodeNodeHolder,string, [number,number]]|undefined{
        if(!this.connectData) return undefined;
        for(const holder of codeNodeHolders){
            if(holder === this) continue;

            const holderWidth = holder.getWidth();
            if(!(mouse.x>holder.x-10 && mouse.x<holder.x+holderWidth+10&&mouse.y>holder.y-10&&mouse.y<holder.y+holder.getHeight()+10))
                continue;

            if(this.connectData[0] === "input"){
                for(const output in holder.node.outputs){
                    if(holder.node.outputs[output] === this.node.inputs[this.connectData[1]]!.type &&
                            distTo(mouse.x, mouse.y, holder.x+holderWidth, holder.y+holder.outputPort(output)!)<8){
                        return [holder, output, [holder.x-this.x+holderWidth, holder.y-this.y+holder.outputPort(output)!]];
                    }
                }
            }else{
                for(const input in holder.node.inputs){
                    if((holder.node.inputs[input]!.type === this.node.outputs[this.connectData[1]]! ||
                        holder.node.inputs[input]!.type.slice(0,"unknown".length) === "unknown") &&
                            distTo(mouse.x, mouse.y, holder.x, holder.y+holder.inputPort(input)!)<8){
                        return [holder, input, [holder.x-this.x, holder.y-this.y+holder.inputPort(input)!]];
                    }
                }
            }
        }
    }

    defineNode(data:{[k in ('a'|'b'|'c'|'d'|'e'|'f'|'g'|'h')]:ValType}){
        if(this.node!==undefined){
            //todo
        }
        const newNode = this.nodeCreator(data);

        for(const input in this.node.inputs){
            if(this.node.inputs[input]?.connection === undefined) continue;
            if(newNode.inputs[input]?.type !== this.node.inputs[input].type) return false;
        }

        this.node.nElement=this;
        return true;
    }
}

type contextMenuShape = (({text:string}&({onClick:()=>void}|{onClick:contextMenuShape, open?:boolean}))|"line")[]
const contextMenu = new (class extends NElement{
    private isOpen:contextMenuShape|false=false;
    private opened=false;
    constructor(x:number, y:number) {
        super(x, y);
        this.z=100;
    }
    open(options:contextMenuShape){
        this.isOpen=options;
        this.x=mouse.x;
        this.y=mouse.y;
        this.opened=true;
    }
    close(){
        this.isOpen=false;
    }
    render() {
        if(!this.isOpen) return;
        ctx.fillStyle="#fff";
        ctx.lineWidth=2;
        ctx.strokeStyle="#000";
        ctx.beginPath();
        const dims = this.dims()!;
        ctx.roundRect(0,0,dims.width, dims.height,8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle="#000";
        let y=0;
        ctx.font="16px sans-serif";
        ctx.textBaseline="top";
        for(const line of this.isOpen){
            if(line==="line"){
                ctx.fillRect(8,y+3,dims.width-16,2);
                y+=8;
            }else{
                if(mouse.x>this.x&&mouse.y>this.y+y&&mouse.x<this.x+dims.width&&mouse.y<this.y+y+28){
                    ctx.save();
                    ctx.beginPath();
                    ctx.fillStyle="#0002";
                    ctx.roundRect(0,y,dims.width,28,
                        line===this.isOpen[0] ? [8,8,0,0] :
                        line===this.isOpen.at(-1) ? [0,0,8,8] :
                        [0,0,0,0]);
                    ctx.fill();
                    ctx.restore();
                }
                ctx.fillText(line.text, 8, y+7);
                y+=28;
            }
        }

        super.render();
    }
    private dims(){
        if(this.isOpen===false) return;
        ctx.save();
        let width=0;
        let height=0;
        ctx.font="16px sans-serif";
        for(const line of this.isOpen){
            if(line === "line"){
                height+=8;
            }else{
                const metrics = ctx.measureText(line.text);
                width=Math.max(width,metrics.width);
                height+=28;
            }
        }
        ctx.restore();
        return {width:width+16, height};
    }
    private isIn(x:number,y:number){
        if(this.isOpen===false) return false;
        const dims=this.dims()!;
        return (x>0&&x<dims.width&&y>0&&y<dims.height);
    }
    mouseDown(x: number, y: number): boolean {
        if(this.isIn(x,y)){
            return true;
        }
        this.close();
        return super.mouseDown(x, y);
    }
    mouseUp(x: number, y: number): boolean {
        if(this.opened){
            this.opened=false;
            return true;
        }
        if(this.isIn(x,y) && this.isOpen!==false){
            let yH=0;
            for(const line of this.isOpen){
                if(line==="line"){
                    if(y<yH+8) break;
                    yH+=8;
                }else{
                    if(y<yH+28){
                        this.close();
                        console.log(line.onClick)
                        if(line.onClick instanceof Function) line.onClick();
                        else {
                            this.open(line.onClick);
                            this.opened=false;
                        }
                        break;
                    }
                    yH+=28;
                }
            }
            return true;
        }
        this.close();
        return super.mouseUp(x, y);
    }
})(0,0);
function addNodeAtMouse(node:CodeNode<any,any>, name:string){
    new CodeNodeHolder(mouse.x, mouse.y, node, name).parent(root);
}
const root = new (class extends NElement{
    constructor(){
        super(0,0);
    }

    render(){
        if(this.dragging){
            camera.x+=mouse.rdx;
            camera.y+=mouse.rdy;
        }
        mouse.rdx=0;
        mouse.rdy=0;

        ctx.resetTransform();
        ctx.fillStyle="#ffffff";
        ctx.fillRect(0,0,canvas.width,canvas.height);

        ctx.strokeStyle = "#ccdddd";
        ctx.lineWidth = camera.scale*2;
        const size=30*camera.scale;
        for(let x=-camera.x%size;x<window.innerWidth;x+=size){
            ctx.beginPath();
            ctx.moveTo(x,0);
            ctx.lineTo(x,window.innerHeight);
            ctx.stroke();
        }
        for(let y=-camera.y%size;y<window.innerHeight;y+=size){
            ctx.beginPath();
            ctx.moveTo(0,y);
            ctx.lineTo(window.innerWidth, y);
            ctx.stroke();
        }

        ctx.save();
        ctx.translate(-camera.x, -camera.y);
        ctx.scale(camera.scale, camera.scale);
        super.render();
        ctx.restore();
    }

    private dragging=false;
    mouseUp(x: number, y: number) {
        this.dragging=false;
        super.mouseUp(x, y);
        return true;
    }
    mouseDown(x: number, y: number) {
        if(super.mouseDown(x, y)) return true;
        this.dragging=true;
        return true;
    }
    context() {
        if(super.context()) return true;
        contextMenu.open([{
            text:"New node",
            onClick:[
                {text:"Value", onClick:[
                    {text:"Number", onClick:()=>{
                        const num = parseInt(prompt("Number value") ?? "0");
                        addNodeAtMouse(nodes.value("number", num), num.toString());
                    }},
                    {text:"True/False", onClick:()=>{
                        const val = confirm("true? (cancel for false)")
                        addNodeAtMouse(nodes.value("boolean", val), val.toString());
                    }},
                    {text:"String", onClick:()=>{
                        const val = prompt("String value") ?? "";
                        addNodeAtMouse(nodes.value("string", val), `"${val}"`);
                    }},
                    {text:"Side", onClick:()=>{
                        const val = confirm("player's side? (cancel for cpu side)")
                        addNodeAtMouse(nodes.value("side", val?Side.A:Side.B), val?"Player's Side":"CPU's Side");
                    }},
                    {text:"Stat", onClick:()=>{
                        let val=Stat.RED;
                        while(true){
                            if(confirm(statTernary(val,"Red","Blue","Yellow")+" stat?"))break;
                            val=getVictim(val);
                        }
                        addNodeAtMouse(nodes.value("stat", val), statTernary(val,"Red Stat","Blue Stat","Yellow Stat"));
                    }},
                ]},{
                    text:"If",
                    onClick:()=>addNodeAtMouse(nodes.ternary("unknowna"),"If")
                }
            ]
        }])
        return true;
    }

    scroll(dist: number): boolean {
        if(super.scroll(dist)) return true;
        const oldScale=camera.scale;
        camera.scale = Math.max(0.3,Math.min(10,camera.scale*2**(dist*0.001)));
        camera.x=(camera.x+mouse.rx)/oldScale*camera.scale-mouse.rx;
        camera.y=(camera.y+mouse.ry)/oldScale*camera.scale-mouse.ry;
        return true;
    }
})();
contextMenu.parent(root);

const supplier4=new CodeNodeHolder(-150,-100,nodes.value("number",4), "4");
const adder = nodes.math("add");
//@ts-expect-error
new CodeNodeHolder(0,0,adder.connect(supplier4.node,"value","a"), "Add").parent(root);
supplier4.parent(root);
new CodeNodeHolder(-150,100,nodes.value("number", 5), "5").parent(root);
setInterval(()=>{
    console.log(adder.call().result);
},1000)

function render(){
    root.render();
    canvas.style.cursor = root.cursor(mouse.x,mouse.y) ?? "default";
    requestAnimationFrame(render);
}
render();