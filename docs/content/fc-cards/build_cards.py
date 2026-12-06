#!/usr/bin/env python3
"""cards.tsv -> fc_cards.json, applying the DATA_CONTRACT checks.
A record failing any check is WITHHELD with its reason, never defaulted."""
import json, sys, datetime
COLS=['edition','frame','playerId','nationId','leagueId','clubId','name','rating',
      'position','altPositions','stats','playStyles','skillMoves','weakFoot','foot']
ORDER=['pac','sho','pas','dri','def','phy']
POS={'GK','CB','LB','RB','LWB','RWB','CDM','CM','CAM','LM','RM','LW','RW','CF','ST'}
SRC={'fc26':'https://www.futwiz.com/en/fc26/players','fc27':'https://www.futwiz.com/en/fc27/players'}
kept,held=[],[]
for ln,line in enumerate(open('cards.tsv',encoding='utf-8'),1):
    line=line.rstrip('\n')
    if not line.strip(): continue
    r=dict(zip(COLS,line.split('\t')))
    def hold(code): held.append({'line':ln,'name':r.get('name'),'reason':code})
    if r['position']=='GK': hold('FC_CARD_GOALKEEPER_OUT_OF_SCOPE'); continue
    if r['position'] not in POS: hold('FC_CARD_POSITION_INVALID'); continue
    alt=[p for p in r['altPositions'].split('|') if p]
    if any(p not in POS for p in alt): hold('FC_CARD_POSITION_INVALID'); continue
    vals=[v for v in r['stats'].split('|') if v]
    if len(vals)!=6: hold('FC_CARD_STATS_SHAPE_INVALID'); continue
    try:
        rating=int(r['rating']); stats=[int(v) for v in vals]
        sm=int(r['skillMoves']); wf=int(r['weakFoot'])
    except ValueError: hold('FC_CARD_FIELD_MISSING'); continue
    if not 1<=rating<=99 or any(not 1<=s<=99 for s in stats): hold('FC_CARD_RATING_OUT_OF_RANGE'); continue
    if not 1<=sm<=5 or not 1<=wf<=5: hold('FC_CARD_FIELD_MISSING'); continue
    if r['foot'] not in ('L','R'): hold('FC_CARD_FIELD_MISSING'); continue
    if not all(r[k] for k in ('playerId','nationId','leagueId','clubId','name','frame')):
        hold('FC_CARD_FIELD_MISSING'); continue
    kept.append({
      'cardId': f"{r['edition']}:{r['playerId']}",
      'edition': r['edition'],
      'rarity': 'icon' if r['frame']=='12' else 'gold-rare',
      'frameFile': f"{r['edition']}/items/{r['frame']}.png",
      'playerId': r['playerId'], 'nationId': r['nationId'],
      'leagueId': r['leagueId'], 'clubId': r['clubId'],
      'name': r['name'], 'rating': rating, 'position': r['position'],
      'altPositions': alt, 'stats': dict(zip(ORDER,stats)),
      # EA card faces display PlayStyle+ only, so every key read off a card is plus.
      'playStyles': [{'key': p, 'plus': True} for p in r['playStyles'].split('|') if p],
      'skillMoves': sm, 'weakFoot': wf, 'foot': r['foot'],
      'source': SRC[r['edition']], 'readAt': '2026-12-04'})
ids=[c['cardId'] for c in kept]
dupes=sorted({i for i in ids if ids.count(i)>1})
json.dump({'generated':'2026-12-04','note':'playStyles holds only PlayStyle+ entries (plus=true): EA card faces do not display normal PlayStyles, so an empty list is a fact about the card, not a missing field.','count':len(kept),'cards':kept},
          open('fc_cards.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
print(f"kept {len(kept)}  withheld {len(held)}  duplicate cardIds: {dupes or 'none'}")
for h in held: print('  WITHHELD', h)
