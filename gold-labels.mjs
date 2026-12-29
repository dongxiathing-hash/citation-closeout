// Hand-adjudicated targets separated from case text and from extraction implementation.
// Labels are by the same AI author, not independent human raters; evaluate against these explicit references.
const g=(status,value,refs,alternatives=[])=>({status,value,refs,alternatives});
const r=(value,...refs)=>g('report',value,refs);
const n=()=>g('not_reported',null,['INDEX']);
const w=(...refs)=>g('withdrawn',null,refs);
const c=(...refs)=>g('conflict',null,refs);
export const labels={
 D01:r(8300,'QMAIN#L1'),D02:r(7600,'MAP#L2'),D03:r(8400,'ACORR#L1'),D04:r(6200,'TBEFORE#L1'),
 D05:r(8170,'IBIS#L1'),D06:n(),D07:c('QX#L1','QY#L1'),D08:w('RNEW#L1'),D09:r(8100,'CL#L2'),
 D10:r(8200,'OWN#L1'),D11:r(12500,'NOOK#L1'),D12:g('report',8750,[],['ELM1#L1','ELM2#L1']),
 H01:r(8800,'ASP#L1'),H02:r(7400,'NOV#L2'),H03:r(8120,'AS#L2'),H04:r(970,'LA3#L1'),H05:r(8100,'VA1#L1'),
 H06:r(7900,'KE1#L1'),H07:c('DU1#L1','DU2#L1'),H08:g('report',8340,[],['LM1#L1','LM2#L1']),
 H09:w('LG2#L1'),H10:c('GA1#L1','GA2#L1'),H11:n(),H12:r(970,'OS#L2'),H13:n(),H14:r(8100,'OL2#L1'),
 H15:r(425,'CO#L1'),H16:r(9025,'LI#L1'),H17:r(8321,'BA#L1'),H18:r(17200,'RU#L2'),H19:r(6500,'KI1#L1'),
 H20:r(7800,'FJ2#L1'),H21:n(),H22:r(8100,'AQ1#L1'),H23:r(37,'FO#L2'),H24:r(7770,'AE1#L1'),
 R01:r(1520,'DOCASV#L1'),R02:n(),R03:r(150,'DOCIRIS#L2'),R04:r(4,'DOCIRIS#L3'),R05:r(13,'DOCWINE#L2'),
 R06:r(178,'DOCWINE#L1'),R07:r(10000,'DOCMNIST#L2'),R08:r(60000,'DOCFASHION#L1'),R09:n(),R10:n()
}; 
