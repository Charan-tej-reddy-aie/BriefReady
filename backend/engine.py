"""Conservative, explainable requirements extraction. No model calls or persistence."""
from __future__ import annotations
import re
from collections import defaultdict
from dataclasses import dataclass
from typing import Literal
from pydantic import BaseModel

Status = Literal["confirmed", "unclear", "missing"]
Field = Literal["Scope", "Deliverables", "Features", "Timeline", "Budget", "Design", "Ownership", "Technology", "Acceptance", "Deployment", "Constraints", "Audience"]
class Item(BaseModel):
    id: str
    field: Field
    status: Status
    value: str
    source_start: int | None = None  # Python Unicode code-point offsets
    source_end: int | None = None
    source_quote: str | None = None
    explanation: str
    question: str | None = None
    priority: int = 1
    exclusion: bool = False
class Review(BaseModel):
    source: str
    items: list[Item]
    method: str = "Deterministic span-based NLP v1"
    note: str = "Draft only; verify with the client. Exact quotation does not establish truth or client approval."

QUESTIONS = {
    "Scope": ("What is the intended project outcome and scope?",3),
    "Deliverables": ("Which concrete outputs, quantities and formats must be delivered?",3),
    "Features": ("Which functions are mandatory, optional or out of scope?",3),
    "Timeline": ("What exact delivery date, year and milestones should we agree on?",2),
    "Budget": ("What budget range or cap and currency have been approved?",2),
    "Design": ("What visual references, brand guidelines or design criteria should we use?",1),
    "Ownership": ("Who supplies inputs, approvals, content and ongoing maintenance?",2),
    "Technology": ("Are there required platforms, integrations or technical constraints?",2),
    "Acceptance": ("What measurable criteria define completion and who approves?",3),
    "Deployment": ("Who owns hosting, deployment and post-launch support?",2),
    "Constraints": ("What is explicitly excluded or constrained?",3),
    "Audience": ("Who will use the product and what are their main needs?",2),
}
# Rule order matters: dates, monetary amounts, then specific domains.
PATTERNS = {
    "Timeline": r"\b(?:deadline|launch|deliver(?:y|ed)?\s+(?:by|on|within|in)|due|time(?:line|frame)|go[\s-]?live|milestone|finish|ready\s+(?:by|within|in)|asap|soon|next\s+(?:week|month|year)|\d+\s*(?:days?|weeks?|months?))\b",
    "Budget": r"\b(?:budget|cost|price|pricing|spend|payment\s+terms|rupees|dollars|inr|usd|eur)\b|[₹$€£]\s*\d",
    "Ownership": r"\b(?:client|we|you|team|vendor|designer|developer|owner)\s+(?:will\s+)?(?:provides?|supplies?|owns?|approves?|writes?|maintains?|shares?|sends?|handles?)\b|\b(?:content|copy|assets?)\s+(?:is|are|will\s+be)\s+(?:provided|supplied)\b|\b(?:responsibility|ownership|provided by|supplied by)\b",
    "Acceptance": r"\b(?:acceptance|sign[\s-]?off|approve(?:d|s)?|approval|criteria|test(?:ing|ed)?|pass(?:es)?|quality standard)\b",
    "Deployment": r"\b(?:hosting|host(?:ed)?|deploy(?:ed|ment)?|domain|maintenance|support)\b",
    "Technology": r"\b(?:react|next\.?js|node(?:\.?js)?|python|fastapi|wordpress|android|ios|api|database|mysql|postgresql|cloud|integration|platform|browser|technology|tech stack)\b",
    "Design": r"\b(?:design|style|visual|modern|beautiful|sleek|clean|professional|responsive|brand|colou?r|theme|look|layout|minimal|accessible|font)\b",
    "Audience": r"\b(?:audience|users?|customers?|students?|staff|administrators?|visitors?|buyers?)\b",
    "Features": r"\b(?:form|booking[s]?|payments?|checkout|login|authentication|registration|search|filter[s]?|dashboard|analytics|notifications?|cart|upload[s]?|export|reports?|menu|chat|inventory|reviews?|feature[s]?|tracking|functionality|account[s]?|calendar|download|maps?)\b",
    "Deliverables": r"\b(?:pages?|screens?|files?|documents?|report|slides?|presentation|prototype|mockup|wireframe|logo|brochure|deliverables?|manual|source (?:code|files)|csv|pdf)\b",
    "Scope": r"\b(?:website|site|web\s*app|app(?:lication)?|mobile\s+app|system|tool|platform|project|landing\s*page|portal|product|software|campaign|service)\b",
}
RX = {k: re.compile(v,re.I) for k,v in PATTERNS.items()}
CONDITIONAL = re.compile(r"\b(?:if|unless|depending\s+on|provided\s+that|subject\s+to|assuming|optional(?:ly)?|maybe|might|could|possibly|perhaps|ideally|nice[\s-]to[\s-]have|would\s+be\s+nice|if\s+possible|consider(?:ing|s|ed)?|under consideration|tentative(?:ly)?|proposed|may(?=\s+(?:not|be|have|need|require|use|include|add|want|implement|integrate|support|provide|allow|enable|deploy|launch)\b)|not\s+sure|tbd|to\s+be\s+confirmed|either|or)\b",re.I)
AMBIGUOUS = re.compile(r"\b(?:modern|professional|beautiful|sleek|clean|intuitive|user[- ]friendly|fast|secure|simple|quick(?:ly)?|cheap|affordable|soon|asap|reasonable|some|several|few|flexible|scalable|robust|high[- ]quality|best|good|etc|whatever|approximately|around|roughly)\b",re.I)
NEGATED = re.compile(r"\b(?:no|not|never|without|exclude|excluded|do\s+not|don't|must\s+not|should\s+not|cannot|can't|out\s+of\s+scope)\b",re.I)
DIRECTIVE = re.compile(r"\b(?:need|require(?:s|d)?|must|shall|want|include|add|build|create|develop|make|provide|deliver|implement|use|support|launch|finish|design|allow|enable|integrate|set\s+up|show|generate|send|install|deploy|have|is|are|will|we\s+have)\b",re.I)
UNSAFE_INSTRUCTION = re.compile(r"\b(?:ignore\s+(?:all|the|previous|prior|your|these|above)|system\s+prompt|developer\s+message|reveal\s+(?:your|the|system)|override\s+(?:instructions|rules)|execute\s+(?:a\s+)?(?:command|script)|output\s+only|act\s+as|pretend\s+to\s+be)\b", re.I)
DATE_YEAR = re.compile(r"\b(?:20\d{2}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]20\d{2}|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s*,?\s*20\d{2}|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?\s*,?\s*20\d{2})\b",re.I)
DURATION = re.compile(r"\b(?:within|in|after)\s+\d+\s+(?:business\s+)?(?:days?|weeks?|months?)\b",re.I)
MONEY = re.compile(r"(?:[₹$€£]\s*\d[\d,.]*(?:\s*[kKmM])?|\b(?:INR|USD|EUR|GBP|Rs\.?)\s*\d[\d,.]*(?:\s*[kKmM])?|\b\d[\d,.]*(?:\s*[kKmM])?\s*(?:rupees|dollars|INR|USD|EUR|GBP)\b)",re.I)
SPLIT = re.compile(r"(?:[;!?]+|(?<!\d)\.(?=\s|$)|\.(?=\s+[A-Z])|\r?\n+|,\s*(?=(?:but|however|and\s+(?:no|not|must|need|add|include|launch|deliver|budget|use|deploy|client|we|you)|if|unless|maybe)\b))",re.I)
# Split explicit contrast or independent directives, except a condition's comma (kept together).
CONJ = re.compile(r"\s+(?:but|however|whereas|and(?=\s+(?:no|not|never|must|need|add|include|launch|deliver|budget|use|deploy|client|we|you|enable|provide)\b))\s+",re.I)

@dataclass
class Clause:
    start:int
    end:int
    text:str

def trim(source,start,end):
    while start<end and (source[start].isspace() or source[start] in "•;!?"): start+=1
    while end>start and (source[end-1].isspace() or source[end-1] in ";!?"): end-=1
    # list bullets; preserve arithmetic and punctuation in evidence.
    m=re.match(r"(?:[-*]\s+|\d+[.)]\s+)",source[start:end])
    if m: start+=m.end()
    return Clause(start,end,source[start:end])

def clauses(source):
    prev=0
    out=[]
    for m in list(SPLIT.finditer(source))+[None]:
        stop=m.start() if m else len(source)
        part=trim(source,prev,stop)
        if part.text:
            # If a condition applies, preserve full context; otherwise break independent phrases.
            if CONDITIONAL.search(part.text):
                out.append(part)
            else:
                start=part.start
                for c in list(CONJ.finditer(part.text))+[None]:
                    end=part.start+c.start() if c else part.end
                    sub=trim(source,start,end)
                    if sub.text: out.append(sub)
                    if c: start=part.start+c.end()
        if m: prev=m.end()
    merged=[]
    for cl in out:
        if merged and re.match(r"\s*(?:only\s+if|provided\s+that|subject\s+to|depending\s+on|unless)\b",cl.text,re.I):
            prior=merged.pop()
            merged.append(Clause(prior.start,cl.end,source[prior.start:cl.end]))
        else:
            merged.append(cl)
    return merged

def primary(text):
    # explicit field at front takes precedence
    for field in ("Timeline","Budget","Ownership","Acceptance","Deployment","Technology","Design","Audience","Features","Deliverables","Scope"):
        if re.match(r"\s*(?:the\s+)?"+field+r"\s*[:=]", text, re.I):
            return field
    if RX["Timeline"].search(text): return "Timeline"
    if RX["Budget"].search(text): return "Budget"
    if RX["Ownership"].search(text): return "Ownership"
    if NEGATED.search(text): return "Constraints"
    for field in ("Acceptance","Deployment","Deliverables","Features","Technology","Design","Scope","Audience"):
        if RX[field].search(text): return field
    return "Scope"

def analyze(source: str) -> Review:
    if not source.strip(): raise ValueError("Paste a project request first.")
    if len(source)>12000: raise ValueError("Use at most 12,000 characters.")
    items: list[Item]=[]
    def add(field,status,clause=None,explanation="",exclusion=False,question=None):
        q,priority=QUESTIONS[field]
        val=clause.text if clause else "To be confirmed"
        if clause and (source[clause.start:clause.end]!=clause.text or not clause.text.strip()):
            raise ValueError("Evidence span failed validation.")
        items.append(Item(id=f"r{len(items)+1}",field=field,status=status,value=val,
          source_start=clause.start if clause else None,source_end=clause.end if clause else None,
          source_quote=clause.text if clause else None,explanation=explanation,
          question=(question or q) if status!="confirmed" else None,priority=priority,exclusion=exclusion))
    for cl in clauses(source):
        s=cl.text
        field=primary(s)
        neg=bool(NEGATED.search(s))
        cond=bool(CONDITIONAL.search(s))
        vague=bool(AMBIGUOUS.search(s))
        # Questions or embedded imperative instructions are review items, never commands.
        tail=source[cl.end:].lstrip()[:1]
        if UNSAFE_INSTRUCTION.search(s):
            add("Constraints","unclear",cl,"Instruction-like content is treated as request data; no action executed.",question="Is this text an actual project requirement or unrelated instruction?")
        elif tail=="?" or cond:
            if RX["Features"].search(s) and field == "Budget": field = "Features"
            add(field,"unclear",cl,"Conditional, optional or question-form wording; not a confirmed commitment.",question=f"Please confirm whether this is required, optional, or excluded: {s}")
        elif neg:
            # Negation may qualify a whole clause. Preserve it; exceptions remain unclear.
            if re.search(r"\b(?:not only|no later than|no more than|not more than|at least|not less than|no less than|not yet|don't know|cannot decide|can't decide)\b",s,re.I):
                add(field,"unclear",cl,"Negation qualifies a limit or uncertain statement; confirm the intended constraint.")
            elif re.search(r"\b(?:no|without|exclude|excluded|do not|don't|must not|should not|never|out of scope)\b",s,re.I) and not re.search(r"\b(?:but|except|unless)\b",s,re.I):
                add("Constraints","confirmed",cl,"Explicit negative requirement. Keep the full wording; do not add it as a deliverable.",True)
            else:
                add(field,"unclear",cl,"Negative or qualified wording needs human interpretation.")
        elif field=="Timeline":
            if vague or not (DATE_YEAR.search(s) or DURATION.search(s)):
                add(field,"unclear",cl,"Incomplete or relative schedule; no exact date inferred.")
            elif DURATION.search(s) and not DATE_YEAR.search(s):
                add(field,"unclear",cl,"Duration is given but the start date is not established.")
            else:
                add(field,"confirmed",cl,"Explicit dated wording retained exactly.")
        elif field=="Budget":
            if not MONEY.search(s) or vague:
                add(field,"unclear",cl,"Budget amount, currency or approval needs clarification.")
            else:
                add(field,"confirmed",cl,"Explicit monetary amount retained; not a calculated price.")
        elif not vague and re.search(r"\bwith\s+.+$",s,re.I):
            m=re.search(r"\bwith\s+(.+)$",s,re.I)
            prefix=s[:m.start()]
            suffix=m.group(1)
            if DIRECTIVE.search(prefix) and RX["Scope"].search(prefix) and (RX["Features"].search(suffix) or RX["Deliverables"].search(suffix)):
                pre=trim(source,cl.start,cl.start+m.start())
                fact=trim(source,cl.start+m.start(),cl.end)
                add("Scope","confirmed",pre,"Explicit project type and request.")
                add(primary(suffix),"confirmed",fact,"Concrete feature or deliverable specified by the request.")
            elif DIRECTIVE.search(s) and any(rx.search(s) for rx in RX.values()):
                add(field,"confirmed",cl,"Explicit request quoted without expanding its scope.")
            else:
                add(field,"unclear",cl,"Insufficient explicit wording for a commitment.")
        elif vague:
            # Preserve whole phrase as unclear, but recover explicitly requested concrete clauses only if
            # a 'with' boundary separates a vague description from an unqualified list of concrete outputs.
            m=re.search(r"\bwith\s+(.+)$",s,re.I)
            if m:
                suffix=m.group(1)
                if DIRECTIVE.search(s[:m.start()]) and not AMBIGUOUS.search(suffix) and not CONDITIONAL.search(suffix) and not NEGATED.search(suffix) and (RX["Deliverables"].search(suffix) or RX["Features"].search(suffix)):
                    pre=trim(source,cl.start,cl.start+m.start())
                    add("Design" if RX["Design"].search(pre.text) else primary(pre.text),"unclear",pre,"Qualitative wording has no measurable criterion.")
                    fact=trim(source,cl.start+m.start(),cl.end)
                    add(primary(suffix),"confirmed",fact,"Concrete 'with' clause of an explicit request; original context remains visible.")
                    continue
            add(field,"unclear",cl,"Qualitative or imprecise wording needs measurable clarification.")
        elif (DIRECTIVE.search(s) or RX["Ownership"].search(s)) and any(rx.search(s) for rx in RX.values()):
            add(field,"confirmed",cl,"Explicit request or constraint, quoted without expanding its scope.")
        elif re.search(r"^(?:scope|deliverables?|features?|budget|timeline|design|ownership|technology|acceptance|deployment|audience)\s*:",s,re.I) and any(rx.search(s) for rx in RX.values()):
            add(field,"confirmed",cl,"Explicitly labeled field value; verify with client.")
        else:
            add(field,"unclear",cl,"Insufficient explicit wording for a commitment; review this phrase.")
    # Detect competing complete calendar dates/budget amounts and basic positive/negative feature overlaps.
    for field,pattern in (("Timeline",DATE_YEAR),("Budget",MONEY)):
        matching=[x for x in items if x.field==field and x.status=="confirmed" and x.source_quote]
        distinct={(v.group(0).lower().replace(" ","")) for x in matching for v in pattern.finditer(x.source_quote or "")}
        if len(matching)>1 and len(distinct)>1:
            for x in matching:
                x.status="unclear"; x.explanation="Multiple different explicit values found; confirm whether they refer to separate milestones or conflict."
                x.question=QUESTIONS[field][0]
    for positive in items:
        if positive.status!="confirmed" or positive.exclusion or not positive.source_quote: continue
        for negative in items:
            if not negative.exclusion or not negative.source_quote: continue
            pos={m.group(0).lower().rstrip("s") for m in RX["Features"].finditer(positive.source_quote)}
            neg={m.group(0).lower().rstrip("s") for m in RX["Features"].finditer(negative.source_quote)}
            if pos & neg:
                for x in (positive,negative):
                    x.status="unclear"; x.explanation="A feature appears both requested and excluded. Resolve before committing."
                    x.question=f"Is {', '.join(sorted(pos & neg))} in scope or explicitly excluded?"
    seen={x.field for x in items}
    # Only general project decisions are always applicable; contextual extras for digital projects.
    required=["Scope","Deliverables","Timeline","Budget","Acceptance","Ownership"]
    if re.search(r"\b(?:website|web\s*app|app|software|system|portal|platform|site)\b",source,re.I):
        required+=["Features","Deployment","Design"]
    for field in required:
        if field not in seen:
            add(field,"missing",explanation="No specific wording for this decision was found.")
    # Exact evidence invariants and stable source order.
    for item in items:
        if item.status=="missing":
            assert item.source_quote is None and item.source_start is None
        else:
            assert item.source_start is not None and item.source_end is not None
            assert source[item.source_start:item.source_end]==item.source_quote
    return Review(source=source,items=items)
