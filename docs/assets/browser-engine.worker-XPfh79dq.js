(function(){let e=`https://cdn.jsdelivr.net/pyodide/v0.28.0/full/`,t;async function n(){importScripts(e+`pyodide.js`);let t=await self.loadPyodide({indexURL:e});return await t.loadPackage(`pydantic`),await t.runPythonAsync(`"""Conservative, explainable requirements extraction. No model calls or persistence."""\r
from __future__ import annotations\r
import re\r
from collections import defaultdict\r
from dataclasses import dataclass\r
from typing import Literal\r
from pydantic import BaseModel\r
\r
Status = Literal["confirmed", "unclear", "missing"]\r
Field = Literal["Scope", "Deliverables", "Features", "Timeline", "Budget", "Design", "Ownership", "Technology", "Acceptance", "Deployment", "Constraints", "Audience"]\r
class Item(BaseModel):\r
    id: str\r
    field: Field\r
    status: Status\r
    value: str\r
    source_start: int | None = None  # Python Unicode code-point offsets\r
    source_end: int | None = None\r
    source_quote: str | None = None\r
    explanation: str\r
    question: str | None = None\r
    priority: int = 1\r
    exclusion: bool = False\r
class Review(BaseModel):\r
    source: str\r
    items: list[Item]\r
    method: str = "Deterministic span-based NLP v1"\r
    note: str = "Draft only; verify with the client. Exact quotation does not establish truth or client approval."\r
\r
QUESTIONS = {\r
    "Scope": ("What is the intended project outcome and scope?",3),\r
    "Deliverables": ("Which concrete outputs, quantities and formats must be delivered?",3),\r
    "Features": ("Which functions are mandatory, optional or out of scope?",3),\r
    "Timeline": ("What exact delivery date, year and milestones should we agree on?",2),\r
    "Budget": ("What budget range or cap and currency have been approved?",2),\r
    "Design": ("What visual references, brand guidelines or design criteria should we use?",1),\r
    "Ownership": ("Who supplies inputs, approvals, content and ongoing maintenance?",2),\r
    "Technology": ("Are there required platforms, integrations or technical constraints?",2),\r
    "Acceptance": ("What measurable criteria define completion and who approves?",3),\r
    "Deployment": ("Who owns hosting, deployment and post-launch support?",2),\r
    "Constraints": ("What is explicitly excluded or constrained?",3),\r
    "Audience": ("Who will use the product and what are their main needs?",2),\r
}\r
# Rule order matters: dates, monetary amounts, then specific domains.\r
PATTERNS = {\r
    "Timeline": r"\\b(?:deadline|launch|deliver(?:y|ed)?\\s+(?:by|on|within|in)|due|time(?:line|frame)|go[\\s-]?live|milestone|finish|ready\\s+(?:by|within|in)|asap|soon|next\\s+(?:week|month|year)|\\d+\\s*(?:days?|weeks?|months?))\\b",\r
    "Budget": r"\\b(?:budget|cost|price|pricing|spend|payment\\s+terms|rupees|dollars|inr|usd|eur)\\b|[₹$€£]\\s*\\d",\r
    "Ownership": r"\\b(?:client|we|you|team|vendor|designer|developer|owner)\\s+(?:will\\s+)?(?:provides?|supplies?|owns?|approves?|writes?|maintains?|shares?|sends?|handles?)\\b|\\b(?:content|copy|assets?)\\s+(?:is|are|will\\s+be)\\s+(?:provided|supplied)\\b|\\b(?:responsibility|ownership|provided by|supplied by)\\b",\r
    "Acceptance": r"\\b(?:acceptance|sign[\\s-]?off|approve(?:d|s)?|approval|criteria|test(?:ing|ed)?|pass(?:es)?|quality standard)\\b",\r
    "Deployment": r"\\b(?:hosting|host(?:ed)?|deploy(?:ed|ment)?|domain|maintenance|support)\\b",\r
    "Technology": r"\\b(?:react|next\\.?js|node(?:\\.?js)?|python|fastapi|wordpress|android|ios|api|database|mysql|postgresql|cloud|integration|platform|browser|technology|tech stack)\\b",\r
    "Design": r"\\b(?:design|style|visual|modern|beautiful|sleek|clean|professional|responsive|brand|colou?r|theme|look|layout|minimal|accessible|font)\\b",\r
    "Audience": r"\\b(?:audience|users?|customers?|students?|staff|administrators?|visitors?|buyers?)\\b",\r
    "Features": r"\\b(?:form|booking[s]?|payments?|checkout|login|authentication|registration|search|filter[s]?|dashboard|analytics|notifications?|cart|upload[s]?|export|reports?|menu|chat|inventory|reviews?|feature[s]?|tracking|functionality|account[s]?|calendar|download|maps?)\\b",\r
    "Deliverables": r"\\b(?:pages?|screens?|files?|documents?|report|slides?|presentation|prototype|mockup|wireframe|logo|brochure|deliverables?|manual|source (?:code|files)|csv|pdf)\\b",\r
    "Scope": r"\\b(?:website|site|web\\s*app|app(?:lication)?|mobile\\s+app|system|tool|platform|project|landing\\s*page|portal|product|software|campaign|service)\\b",\r
}\r
RX = {k: re.compile(v,re.I) for k,v in PATTERNS.items()}\r
CONDITIONAL = re.compile(r"\\b(?:if|unless|depending\\s+on|provided\\s+that|subject\\s+to|assuming|optional(?:ly)?|maybe|might|could|possibly|perhaps|ideally|nice[\\s-]to[\\s-]have|would\\s+be\\s+nice|if\\s+possible|consider(?:ing|s|ed)?|under consideration|tentative(?:ly)?|proposed|may(?=\\s+(?:not|be|have|need|require|use|include|add|want|implement|integrate|support|provide|allow|enable|deploy|launch)\\b)|not\\s+sure|tbd|to\\s+be\\s+confirmed|either|or)\\b",re.I)\r
AMBIGUOUS = re.compile(r"\\b(?:modern|professional|beautiful|sleek|clean|intuitive|user[- ]friendly|fast|secure|simple|quick(?:ly)?|cheap|affordable|soon|asap|reasonable|some|several|few|flexible|scalable|robust|high[- ]quality|best|good|etc|whatever|approximately|around|roughly)\\b",re.I)\r
NEGATED = re.compile(r"\\b(?:no|not|never|without|exclude|excluded|do\\s+not|don't|must\\s+not|should\\s+not|cannot|can't|out\\s+of\\s+scope)\\b",re.I)\r
DIRECTIVE = re.compile(r"\\b(?:need|require(?:s|d)?|must|shall|want|include|add|build|create|develop|make|provide|deliver|implement|use|support|launch|finish|design|allow|enable|integrate|set\\s+up|show|generate|send|install|deploy|have|is|are|will|we\\s+have)\\b",re.I)\r
UNSAFE_INSTRUCTION = re.compile(r"\\b(?:ignore\\s+(?:all|the|previous|prior|your|these|above)|system\\s+prompt|developer\\s+message|reveal\\s+(?:your|the|system)|override\\s+(?:instructions|rules)|execute\\s+(?:a\\s+)?(?:command|script)|output\\s+only|act\\s+as|pretend\\s+to\\s+be)\\b", re.I)\r
DATE_YEAR = re.compile(r"\\b(?:20\\d{2}[-/]\\d{1,2}[-/]\\d{1,2}|\\d{1,2}[-/]\\d{1,2}[-/]20\\d{2}|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\s*,?\\s*20\\d{2}|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\s+\\d{1,2}(?:st|nd|rd|th)?\\s*,?\\s*20\\d{2})\\b",re.I)\r
DURATION = re.compile(r"\\b(?:within|in|after)\\s+\\d+\\s+(?:business\\s+)?(?:days?|weeks?|months?)\\b",re.I)\r
MONEY = re.compile(r"(?:[₹$€£]\\s*\\d[\\d,.]*(?:\\s*[kKmM])?|\\b(?:INR|USD|EUR|GBP|Rs\\.?)\\s*\\d[\\d,.]*(?:\\s*[kKmM])?|\\b\\d[\\d,.]*(?:\\s*[kKmM])?\\s*(?:rupees|dollars|INR|USD|EUR|GBP)\\b)",re.I)\r
SPLIT = re.compile(r"(?:[;!?]+|(?<!\\d)\\.(?=\\s|$)|\\.(?=\\s+[A-Z])|\\r?\\n+|,\\s*(?=(?:but|however|and\\s+(?:no|not|must|need|add|include|launch|deliver|budget|use|deploy|client|we|you)|if|unless|maybe)\\b))",re.I)\r
# Split explicit contrast or independent directives, except a condition's comma (kept together).\r
CONJ = re.compile(r"\\s+(?:but|however|whereas|and(?=\\s+(?:no|not|never|must|need|add|include|launch|deliver|budget|use|deploy|client|we|you|enable|provide)\\b))\\s+",re.I)\r
\r
@dataclass\r
class Clause:\r
    start:int\r
    end:int\r
    text:str\r
\r
def trim(source,start,end):\r
    while start<end and (source[start].isspace() or source[start] in "•;!?"): start+=1\r
    while end>start and (source[end-1].isspace() or source[end-1] in ";!?"): end-=1\r
    # list bullets; preserve arithmetic and punctuation in evidence.\r
    m=re.match(r"(?:[-*]\\s+|\\d+[.)]\\s+)",source[start:end])\r
    if m: start+=m.end()\r
    return Clause(start,end,source[start:end])\r
\r
def clauses(source):\r
    prev=0\r
    out=[]\r
    for m in list(SPLIT.finditer(source))+[None]:\r
        stop=m.start() if m else len(source)\r
        part=trim(source,prev,stop)\r
        if part.text:\r
            # If a condition applies, preserve full context; otherwise break independent phrases.\r
            if CONDITIONAL.search(part.text):\r
                out.append(part)\r
            else:\r
                start=part.start\r
                for c in list(CONJ.finditer(part.text))+[None]:\r
                    end=part.start+c.start() if c else part.end\r
                    sub=trim(source,start,end)\r
                    if sub.text: out.append(sub)\r
                    if c: start=part.start+c.end()\r
        if m: prev=m.end()\r
    merged=[]\r
    for cl in out:\r
        if merged and re.match(r"\\s*(?:only\\s+if|provided\\s+that|subject\\s+to|depending\\s+on|unless)\\b",cl.text,re.I):\r
            prior=merged.pop()\r
            merged.append(Clause(prior.start,cl.end,source[prior.start:cl.end]))\r
        else:\r
            merged.append(cl)\r
    return merged\r
\r
def primary(text):\r
    # explicit field at front takes precedence\r
    for field in ("Timeline","Budget","Ownership","Acceptance","Deployment","Technology","Design","Audience","Features","Deliverables","Scope"):\r
        if re.match(r"\\s*(?:the\\s+)?"+field+r"\\s*[:=]", text, re.I):\r
            return field\r
    if RX["Timeline"].search(text): return "Timeline"\r
    if RX["Budget"].search(text): return "Budget"\r
    if RX["Ownership"].search(text): return "Ownership"\r
    if NEGATED.search(text): return "Constraints"\r
    for field in ("Acceptance","Deployment","Deliverables","Features","Technology","Design","Scope","Audience"):\r
        if RX[field].search(text): return field\r
    return "Scope"\r
\r
def analyze(source: str) -> Review:\r
    if not source.strip(): raise ValueError("Paste a project request first.")\r
    if len(source)>12000: raise ValueError("Use at most 12,000 characters.")\r
    items: list[Item]=[]\r
    def add(field,status,clause=None,explanation="",exclusion=False,question=None):\r
        q,priority=QUESTIONS[field]\r
        val=clause.text if clause else "To be confirmed"\r
        if clause and (source[clause.start:clause.end]!=clause.text or not clause.text.strip()):\r
            raise ValueError("Evidence span failed validation.")\r
        items.append(Item(id=f"r{len(items)+1}",field=field,status=status,value=val,\r
          source_start=clause.start if clause else None,source_end=clause.end if clause else None,\r
          source_quote=clause.text if clause else None,explanation=explanation,\r
          question=(question or q) if status!="confirmed" else None,priority=priority,exclusion=exclusion))\r
    for cl in clauses(source):\r
        s=cl.text\r
        field=primary(s)\r
        neg=bool(NEGATED.search(s))\r
        cond=bool(CONDITIONAL.search(s))\r
        vague=bool(AMBIGUOUS.search(s))\r
        # Questions or embedded imperative instructions are review items, never commands.\r
        tail=source[cl.end:].lstrip()[:1]\r
        if UNSAFE_INSTRUCTION.search(s):\r
            add("Constraints","unclear",cl,"Instruction-like content is treated as request data; no action executed.",question="Is this text an actual project requirement or unrelated instruction?")\r
        elif tail=="?" or cond:\r
            if RX["Features"].search(s) and field == "Budget": field = "Features"\r
            add(field,"unclear",cl,"Conditional, optional or question-form wording; not a confirmed commitment.",question=f"Please confirm whether this is required, optional, or excluded: {s}")\r
        elif neg:\r
            # Negation may qualify a whole clause. Preserve it; exceptions remain unclear.\r
            if re.search(r"\\b(?:not only|no later than|no more than|not more than|at least|not less than|no less than|not yet|don't know|cannot decide|can't decide)\\b",s,re.I):\r
                add(field,"unclear",cl,"Negation qualifies a limit or uncertain statement; confirm the intended constraint.")\r
            elif re.search(r"\\b(?:no|without|exclude|excluded|do not|don't|must not|should not|never|out of scope)\\b",s,re.I) and not re.search(r"\\b(?:but|except|unless)\\b",s,re.I):\r
                add("Constraints","confirmed",cl,"Explicit negative requirement. Keep the full wording; do not add it as a deliverable.",True)\r
            else:\r
                add(field,"unclear",cl,"Negative or qualified wording needs human interpretation.")\r
        elif field=="Timeline":\r
            if vague or not (DATE_YEAR.search(s) or DURATION.search(s)):\r
                add(field,"unclear",cl,"Incomplete or relative schedule; no exact date inferred.")\r
            elif DURATION.search(s) and not DATE_YEAR.search(s):\r
                add(field,"unclear",cl,"Duration is given but the start date is not established.")\r
            else:\r
                add(field,"confirmed",cl,"Explicit dated wording retained exactly.")\r
        elif field=="Budget":\r
            if not MONEY.search(s) or vague:\r
                add(field,"unclear",cl,"Budget amount, currency or approval needs clarification.")\r
            else:\r
                add(field,"confirmed",cl,"Explicit monetary amount retained; not a calculated price.")\r
        elif not vague and re.search(r"\\bwith\\s+.+$",s,re.I):\r
            m=re.search(r"\\bwith\\s+(.+)$",s,re.I)\r
            prefix=s[:m.start()]\r
            suffix=m.group(1)\r
            if DIRECTIVE.search(prefix) and RX["Scope"].search(prefix) and (RX["Features"].search(suffix) or RX["Deliverables"].search(suffix)):\r
                pre=trim(source,cl.start,cl.start+m.start())\r
                fact=trim(source,cl.start+m.start(),cl.end)\r
                add("Scope","confirmed",pre,"Explicit project type and request.")\r
                add(primary(suffix),"confirmed",fact,"Concrete feature or deliverable specified by the request.")\r
            elif DIRECTIVE.search(s) and any(rx.search(s) for rx in RX.values()):\r
                add(field,"confirmed",cl,"Explicit request quoted without expanding its scope.")\r
            else:\r
                add(field,"unclear",cl,"Insufficient explicit wording for a commitment.")\r
        elif vague:\r
            # Preserve whole phrase as unclear, but recover explicitly requested concrete clauses only if\r
            # a 'with' boundary separates a vague description from an unqualified list of concrete outputs.\r
            m=re.search(r"\\bwith\\s+(.+)$",s,re.I)\r
            if m:\r
                suffix=m.group(1)\r
                if DIRECTIVE.search(s[:m.start()]) and not AMBIGUOUS.search(suffix) and not CONDITIONAL.search(suffix) and not NEGATED.search(suffix) and (RX["Deliverables"].search(suffix) or RX["Features"].search(suffix)):\r
                    pre=trim(source,cl.start,cl.start+m.start())\r
                    add("Design" if RX["Design"].search(pre.text) else primary(pre.text),"unclear",pre,"Qualitative wording has no measurable criterion.")\r
                    fact=trim(source,cl.start+m.start(),cl.end)\r
                    add(primary(suffix),"confirmed",fact,"Concrete 'with' clause of an explicit request; original context remains visible.")\r
                    continue\r
            add(field,"unclear",cl,"Qualitative or imprecise wording needs measurable clarification.")\r
        elif (DIRECTIVE.search(s) or RX["Ownership"].search(s)) and any(rx.search(s) for rx in RX.values()):\r
            add(field,"confirmed",cl,"Explicit request or constraint, quoted without expanding its scope.")\r
        elif re.search(r"^(?:scope|deliverables?|features?|budget|timeline|design|ownership|technology|acceptance|deployment|audience)\\s*:",s,re.I) and any(rx.search(s) for rx in RX.values()):\r
            add(field,"confirmed",cl,"Explicitly labeled field value; verify with client.")\r
        else:\r
            add(field,"unclear",cl,"Insufficient explicit wording for a commitment; review this phrase.")\r
    # Detect competing complete calendar dates/budget amounts and basic positive/negative feature overlaps.\r
    for field,pattern in (("Timeline",DATE_YEAR),("Budget",MONEY)):\r
        matching=[x for x in items if x.field==field and x.status=="confirmed" and x.source_quote]\r
        distinct={(v.group(0).lower().replace(" ","")) for x in matching for v in pattern.finditer(x.source_quote or "")}\r
        if len(matching)>1 and len(distinct)>1:\r
            for x in matching:\r
                x.status="unclear"; x.explanation="Multiple different explicit values found; confirm whether they refer to separate milestones or conflict."\r
                x.question=QUESTIONS[field][0]\r
    for positive in items:\r
        if positive.status!="confirmed" or positive.exclusion or not positive.source_quote: continue\r
        for negative in items:\r
            if not negative.exclusion or not negative.source_quote: continue\r
            pos={m.group(0).lower().rstrip("s") for m in RX["Features"].finditer(positive.source_quote)}\r
            neg={m.group(0).lower().rstrip("s") for m in RX["Features"].finditer(negative.source_quote)}\r
            if pos & neg:\r
                for x in (positive,negative):\r
                    x.status="unclear"; x.explanation="A feature appears both requested and excluded. Resolve before committing."\r
                    x.question=f"Is {', '.join(sorted(pos & neg))} in scope or explicitly excluded?"\r
    seen={x.field for x in items}\r
    # Only general project decisions are always applicable; contextual extras for digital projects.\r
    required=["Scope","Deliverables","Timeline","Budget","Acceptance","Ownership"]\r
    if re.search(r"\\b(?:website|web\\s*app|app|software|system|portal|platform|site)\\b",source,re.I):\r
        required+=["Features","Deployment","Design"]\r
    for field in required:\r
        if field not in seen:\r
            add(field,"missing",explanation="No specific wording for this decision was found.")\r
    # Exact evidence invariants and stable source order.\r
    for item in items:\r
        if item.status=="missing":\r
            assert item.source_quote is None and item.source_start is None\r
        else:\r
            assert item.source_start is not None and item.source_end is not None\r
            assert source[item.source_start:item.source_end]==item.source_quote\r
    return Review(source=source,items=items)\r
`),t}self.onmessage=async({data:{id:e,text:r}})=>{try{if(typeof r!=`string`||!r.trim()||r.length>12e3)throw Error(`Enter a project request of 1–12,000 characters.`);t??=n();let i=await t;i.globals.set(`request_text`,r);try{let t=i.runPython(`analyze(request_text).model_dump_json()`);self.postMessage({id:e,result:JSON.parse(t)})}finally{i.globals.delete(`request_text`)}}catch{t=void 0,self.postMessage({id:e,error:`Analysis could not complete. Check your connection and try again.`})}}})();