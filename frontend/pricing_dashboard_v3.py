#!/usr/bin/env python3
import streamlit as st
import requests
import pandas as pd
import json
from pathlib import Path

st.set_page_config(
    page_title="Drug Pricing",
    page_icon="💊",
    layout="wide",
    initial_sidebar_state="collapsed"
)

# ── Logo ───────────────────────────────────────────────────────────────────────
logo_path = Path(__file__).parent / 'geo_logo.svg'
if logo_path.exists():
    with open(logo_path) as f:
        svg_content = f.read()
    st.markdown(
    f'<div style="margin-top:-3rem;margin-bottom:0.75rem;width:50px;">{svg_content}</div>',
    unsafe_allow_html=True
    )

st.markdown("""
<style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

    .stApp {
        background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%);
        font-family: 'Inter', sans-serif;
    }
    .main .block-container { padding-top: 0.5rem !important; }
    div[data-testid="stVerticalBlock"] > div { gap: 0.5rem !important; }
    .stSelectbox > div > div {
        background: #1e293b !important;
        border: 1px solid #475569 !important;
        border-radius: 12px !important;
        color: #f1f5f9 !important;
    }
    .stSelectbox > div > div > div { color: #f1f5f9 !important; }
    .stSelectbox label, .stNumberInput label {
        color: #94a3b8 !important;
        font-weight: 600 !important;
        font-size: 0.8rem !important;
    }
    .stNumberInput input {
        background: #1e293b !important;
        border: 1px solid #475569 !important;
        border-radius: 12px !important;
        color: #f1f5f9 !important;
    }
    .price-card {
        background: linear-gradient(145deg, rgba(30, 41, 59, 0.8), rgba(30, 41, 59, 0.4));
        border-radius: 12px;
        padding: 0.75rem 1rem;
        border: 1px solid;
        backdrop-filter: blur(10px);
        margin-bottom: 0.5rem;
    }
    .nadac-card    { border-color: rgba(16, 185, 129, 0.4) !important; }
    .costplus-card { border-color: rgba(59, 130, 246, 0.4) !important; }
    .canadian-card { border-color: rgba(239, 68, 68, 0.4) !important; }
    .mexican-card  { border-color: rgba(34, 197, 94, 0.4) !important; }
    .price-value { font-size: 1.75rem; font-weight: 800; }
    .nadac-price    { color: #34d399 !important; }
    .costplus-price { color: #60a5fa !important; }
    .canadian-price { color: #f87171 !important; }
    .mexican-price  { color: #4ade80 !important; }

    header, .stDeployButton { visibility: hidden !important; }
    footer { visibility: hidden !important; }
    #MainMenu { visibility: hidden !important; }
    .stDataFrame { background: transparent !important; }
    .stDataFrame table { background: rgba(30, 41, 59, 0.6) !important; }
    .stDataFrame thead th {
        background: rgba(16, 185, 129, 0.3) !important;
        color: #34d399 !important;
        font-weight: 600 !important;
        text-transform: uppercase !important;
        font-size: 0.75rem !important;
    }
    .stDataFrame tbody td { background: transparent !important; color: #e2e8f0 !important; }
    .stDataFrame tbody tr:hover td { background: rgba(51, 65, 85, 0.5) !important; }
    .streamlit-expanderHeader {
        background: rgba(30, 41, 59, 0.6) !important;
        border-radius: 8px !important;
        font-weight: 600 !important;
        color: #e2e8f0 !important;
    }
    .streamlit-expanderContent { background: transparent !important; }
    .drug-info-header {
        background: rgba(30, 41, 59, 0.4);
        border-radius: 8px;
        padding: 0.75rem 1rem;
        margin-bottom: 0.75rem;
        border-left: 3px solid #60a5fa;
    }
    .drug-info-name  { color: #f1f5f9; font-size: 1rem; font-weight: 600; margin-bottom: 0.25rem; }
    .drug-info-setid { color: #64748b; font-size: 0.75rem; font-family: monospace; }
    .section-label {
        color: #94a3b8; font-size: 0.75rem; font-weight: 600;
        text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem;
    }
    .skeleton-container { margin-top: 1.5rem; }
    .skeleton-loader { display: flex; gap: 1.5rem; }
    .skeleton-column { flex: 1; display: flex; flex-direction: column; gap: 0.75rem; }
    .skeleton-card {
        height: 90px;
        background: linear-gradient(90deg,
            rgba(30, 41, 59, 0.6) 0%, rgba(51, 65, 85, 0.8) 50%, rgba(30, 41, 59, 0.6) 100%);
        background-size: 200% 100%;
        animation: shimmer 1.5s ease-in-out infinite;
        border-radius: 12px;
        border: 1px solid rgba(71, 85, 105, 0.4);
    }
    .skeleton-card.small { height: 70px; }
    .skeleton-card.large { height: 300px; }
    @keyframes shimmer {
        0%   { background-position: 200% 0; }
        100% { background-position: -200% 0; }
    }
    .index-badge {
        background: rgba(16, 185, 129, 0.1);
        border: 1px solid rgba(16, 185, 129, 0.3);
        border-radius: 8px; padding: 0.4rem 0.75rem;
        font-size: 0.7rem; color: #34d399; font-weight: 600;
    }
    .index-badge-warn {
        background: rgba(245, 158, 11, 0.1);
        border: 1px solid rgba(245, 158, 11, 0.3);
        border-radius: 8px; padding: 0.4rem 0.75rem;
        font-size: 0.7rem; color: #fbbf24; font-weight: 600;
    }
</style>
""", unsafe_allow_html=True)

# ── Constants ──────────────────────────────────────────────────────────────────
SPACE_ID                = 'e8173628fb65f0957475a58933040614'
API_URL                 = 'https://testnet-api.geobrowser.io/graphql'
PACKAGE_API_URL         = 'http://localhost:8003'
COSTPLUS_DISPENSING_FEE = 5.00
NADAC_DISPENSING_FEE    = 5.00
CANADIAN_DISPENSING_FEE = 5.00
MEXICAN_DISPENSING_FEE  = 5.00
PRICING_INDEX_FILE      = Path(__file__).parent / 'pricing_index.json'

TYPE_IDS = {
    'IN':  'b1bb9b33cdd247dfaf02ad98506c39eb',
    'SCD': 'a844e0f3a48d4e82b234da893aee4291',
    'SBD': '2033a9f3942a4c828dcdfe0411609450',
}

RELATION_IDS = {
    'SEMANTIC_CLINICAL_DRUGS': 'c1617a1e32844adeb5ff4c4445dc2ba6',
    'SEMANTIC_BRANDED_DRUGS':  'da89d8e2f052468f92ae5e8557ff1e78',
    'NDCS':                    '199c04685b3c49d3b09cdb32a40459cc',
}

PROPERTY_IDS = {
    'NADAC_UNIT_PRICE':     '866fe5eeda584f1aba92522cfeccfac0',
    'COST_PLUS_UNIT_PRICE': 'a8c3eeb8f1ba45fca53094ccbe77351d',
    'SPL_SET_ID':           '97ad7e68cb4547b281655b9666958b45',
}


# ── GraphQL helper ─────────────────────────────────────────────────────────────
def fetch_graphql(query):
    try:
        res  = requests.post(API_URL, json={'query': query})
        data = res.json()
        if 'errors' in data:
            st.error(f"GraphQL error: {data['errors'][0].get('message', 'Unknown error')}")
            return None
        return data.get('data')
    except Exception as e:
        st.error(f"Request error: {e}")
        return None


# ── Pricing index ──────────────────────────────────────────────────────────────
@st.cache_data(ttl=3600, show_spinner=False)
def load_pricing_index() -> dict:
    if not PRICING_INDEX_FILE.exists():
        return {
            'loaded': False,
            'priced_product_ids':      set(),
            'priced_ingredient_ids':   set(),
            'nadac_ingredient_ids':    set(),
            'costplus_ingredient_ids': set(),
            'stats': {},
        }
    with open(PRICING_INDEX_FILE) as f:
        raw = json.load(f)
    return {
        'loaded':                  True,
        'priced_product_ids':      set(raw.get('priced_product_ids', [])),
        'priced_ingredient_ids':   set(raw.get('priced_ingredient_ids', [])),
        'nadac_ingredient_ids':    set(raw.get('nadac_ingredient_ids', [])),
        'costplus_ingredient_ids': set(raw.get('costplus_ingredient_ids', [])),
        'stats':                   raw.get('stats', {}),
    }


# ── Data fetchers ──────────────────────────────────────────────────────────────
@st.cache_data(ttl=300, show_spinner=False)
def fetch_ingredients():
    results, cursor, has_more = [], None, True
    while has_more:
        after = f', after: "{cursor}"' if cursor else ''
        query = f'''
        {{
            entitiesConnection(
                spaceId: "{SPACE_ID}",
                typeId: "{TYPE_IDS['IN']}",
                first: 1000{after}
            ) {{
                edges {{ node {{ id name }} }}
                pageInfo {{ hasNextPage endCursor }}
            }}
        }}
        '''
        data = fetch_graphql(query)
        if not data:
            break
        conn     = data['entitiesConnection']
        results.extend(e['node'] for e in conn['edges'])
        has_more = conn['pageInfo']['hasNextPage']
        cursor   = conn['pageInfo'].get('endCursor')

    return sorted(
        [{'id': e['id'], 'name': e['name'][:1].upper() + e['name'][1:]} for e in results],
        key=lambda x: x['name'].lower()
    )


@st.cache_data(ttl=300, show_spinner=False)
def fetch_products_for_ingredient(ingredient_id: str) -> list:
    query = f'''
    {{
        entity(id: "{ingredient_id}") {{
            scds: relations(
                filter: {{ typeId: {{ in: ["{RELATION_IDS['SEMANTIC_CLINICAL_DRUGS']}"] }} }},
                first: 300
            ) {{
                nodes {{ toEntity {{ id name }} }}
            }}
            sbds: relations(
                filter: {{ typeId: {{ in: ["{RELATION_IDS['SEMANTIC_BRANDED_DRUGS']}"] }} }},
                first: 300
            ) {{
                nodes {{ toEntity {{ id name }} }}
            }}
        }}
    }}
    '''
    data = fetch_graphql(query)
    if not data or not data.get('entity'):
        return []

    entity   = data['entity']
    products = []
    for rel in entity.get('scds', {}).get('nodes', []):
        products.append({'id': rel['toEntity']['id'], 'name': rel['toEntity']['name'], 'type': 'SCD'})
    for rel in entity.get('sbds', {}).get('nodes', []):
        products.append({'id': rel['toEntity']['id'], 'name': rel['toEntity']['name'], 'type': 'SBD'})

    return sorted(products, key=lambda x: x['name'])


def fetch_product_ndcs(product_id: str) -> list:
    query = f'''
    {{
        entity(id: "{product_id}") {{
            id name
            relations(first: 100) {{
                nodes {{
                    type {{ name }}
                    toEntity {{ id name }}
                }}
            }}
        }}
    }}
    '''
    data = fetch_graphql(query)
    if not data or not data.get('entity'):
        return []

    ndc_relations = [
        rel for rel in data['entity']['relations']['nodes']
        if rel['type']['name'] == 'NDCs'
    ]

    all_ndcs = []
    for rel in ndc_relations:
        ndc_id   = rel['toEntity']['id']
        ndc_name = rel['toEntity']['name']

        ndc_query = f'''
        {{
            entity(id: "{ndc_id}") {{
                id name
                values(first: 50, filter: {{ propertyId: {{ in: [
                    "{PROPERTY_IDS['NADAC_UNIT_PRICE']}",
                    "{PROPERTY_IDS['COST_PLUS_UNIT_PRICE']}",
                    "{PROPERTY_IDS['SPL_SET_ID']}"
                ] }} }}) {{
                    nodes {{
                        property {{ id name }}
                        float
                        text
                    }}
                }}
            }}
        }}
        '''
        ndc_data = fetch_graphql(ndc_query)
        if not ndc_data or not ndc_data.get('entity'):
            continue

        values       = ndc_data['entity'].get('values', {}).get('nodes', [])
        nadac_val    = next((v['float'] for v in values if v['property']['id'] == PROPERTY_IDS['NADAC_UNIT_PRICE']),    None)
        costplus_val = next((v['float'] for v in values if v['property']['id'] == PROPERTY_IDS['COST_PLUS_UNIT_PRICE']), None)
        set_id       = next((v['text']  for v in values if v['property']['id'] == PROPERTY_IDS['SPL_SET_ID']),          None)

        all_ndcs.append({
            'id': ndc_id, 'name': ndc_name,
            'nadac': nadac_val, 'costplus': costplus_val, 'set_id': set_id,
        })

    return all_ndcs


@st.cache_data(ttl=300, show_spinner=False)
def fetch_package_insert(set_id: str):
    try:
        res = requests.get(f"{PACKAGE_API_URL}/drug/{set_id}")
        if res.ok:
            return res.json()
    except:
        pass
    return None


# ── Session state ──────────────────────────────────────────────────────────────
if 'ndcs_cache'        not in st.session_state: st.session_state.ndcs_cache        = {}
if 'package_cache'     not in st.session_state: st.session_state.package_cache     = {}
if 'cached_product_id' not in st.session_state: st.session_state.cached_product_id = None


# ── Load pricing index ─────────────────────────────────────────────────────────
pricing_index = load_pricing_index()


# ── Fetch + filter ingredients ─────────────────────────────────────────────────
all_ingredients = fetch_ingredients()

if pricing_index['loaded'] and pricing_index['priced_ingredient_ids']:
    ingredients = [i for i in all_ingredients
                   if i['id'] in pricing_index['priced_ingredient_ids']]
else:
    ingredients = all_ingredients


# ── Sidebar: index status ──────────────────────────────────────────────────────
with st.sidebar:
    if pricing_index['loaded']:
        stats = pricing_index['stats']
        st.markdown(f'''
        <div class="index-badge">
            ✓ Pricing index active<br>
            {stats.get("priced_ingredients", "?"):,} ingredients
            &nbsp;·&nbsp;
            {stats.get("priced_products", "?"):,} products<br>
            Built: {stats.get("generated_at", "unknown")[:10]}
        </div>
        ''', unsafe_allow_html=True)
    else:
        st.markdown('''
        <div class="index-badge-warn">
            ⚠ No pricing index<br>
            Run build_pricing_index.py<br>
            Showing all ingredients
        </div>
        ''', unsafe_allow_html=True)


# ── Layout ─────────────────────────────────────────────────────────────────────
col1, col2, col3 = st.columns([2, 2, 1])

with col1:
    ingredient_names         = ['Select...'] + [i['name'] for i in ingredients]
    selected_ingredient_name = st.selectbox('Ingredient', ingredient_names, key='ingredient_select')

    selected_ingredient = None
    if selected_ingredient_name and selected_ingredient_name != 'Select...':
        selected_ingredient = next(
            (i for i in ingredients if i['name'] == selected_ingredient_name), None
        )

with col2:
    if selected_ingredient:
        all_products = fetch_products_for_ingredient(selected_ingredient['id'])

        if pricing_index['loaded'] and pricing_index['priced_product_ids']:
            filtered_products = [
                p for p in all_products
                if p['id'] in pricing_index['priced_product_ids']
            ]
        else:
            filtered_products = all_products

        if filtered_products:
            product_options = ['Select...'] + [
                f"{p['name']} [{p['type']}]" if p['type'] == 'SBD' else p['name']
                for p in filtered_products
            ]
            selected_product_name = st.selectbox('Product', product_options, key='product_select')

            selected_product = None
            if selected_product_name and selected_product_name != 'Select...':
                actual_name      = selected_product_name.split(' [')[0] if ' [' in selected_product_name else selected_product_name
                selected_product = next(
                    (p for p in filtered_products if p['name'] == actual_name), None
                )
        else:
            st.selectbox('Product', ['No priced products found'], disabled=True, key='product_empty')
            selected_product = None
    else:
        st.selectbox('Product', ['Select ingredient first...'], disabled=True, key='product_disabled')
        selected_product = None

with col3:
    quantity = st.number_input('Qty', min_value=1, max_value=1000, value=30, step=1)


# ── Pricing placeholder ────────────────────────────────────────────────────────
pricing_placeholder = st.empty()


def render_pricing_skeleton():
    pricing_placeholder.markdown('''
    <div class="skeleton-container">
        <div class="skeleton-loader">
            <div class="skeleton-column">
                <div class="skeleton-card"></div>
                <div class="skeleton-card"></div>
                <div class="skeleton-card"></div>
                <div class="skeleton-card"></div>
                <div class="skeleton-card large"></div>
            </div>
            <div class="skeleton-column">
                <div class="skeleton-card small"></div>
                <div class="skeleton-card large"></div>
            </div>
        </div>
    </div>
    ''', unsafe_allow_html=True)


def render_pricing_data(selected_product, ndcs_with_pricing,
                         best_nadac, best_costplus, best_ndc,
                         package_data, quantity,
                         canadian_ndcs=None, mexican_price=None):

    nadac_total    = best_nadac    * quantity + NADAC_DISPENSING_FEE    if best_nadac    else None
    costplus_total = best_costplus * quantity + COSTPLUS_DISPENSING_FEE if best_costplus else None

    canadian_ndcs  = canadian_ndcs or []
    best_canadian  = min((d['unit_price'] for d in canadian_ndcs if d.get('unit_price')), default=None)
    canadian_total = best_canadian * quantity + CANADIAN_DISPENSING_FEE if best_canadian else None
    mexican_total  = mexican_price * quantity + MEXICAN_DISPENSING_FEE  if mexican_price  else None

    with pricing_placeholder.container():
        st.markdown('---')
        left_col, right_col = st.columns([1, 1])

        with left_col:

            # ── 🇺🇸 CMS NADAC ──────────────────────────────────────────────────
            if best_nadac:
                st.markdown(f'''
                <div class="price-card nadac-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.25rem;">
                        <span style="color:#94a3b8;font-size:0.7rem;font-weight:600;">🇺🇸 CMS NADAC</span>
                        <span style="background:rgba(16,185,129,0.15);color:#34d399;padding:0.15rem 0.5rem;border-radius:12px;font-size:0.6rem;font-weight:600;">NATIONAL AVG</span>
                    </div>
                    <div class="price-value nadac-price">${nadac_total:.2f}</div>
                    <div style="color:#64748b;font-size:0.75rem;">
                        ${best_nadac:.4f}/unit × {quantity} + ${NADAC_DISPENSING_FEE:.2f} dispensing fee
                    </div>
                </div>
                ''', unsafe_allow_html=True)
            else:
                st.markdown('''
                <div class="price-card" style="border-color:rgba(148,163,184,0.3);">
                    <span style="color:#94a3b8;font-size:0.7rem;font-weight:600;">🇺🇸 CMS NADAC</span>
                    <div style="color:#64748b;font-size:1rem;margin-top:0.25rem;">Not Available</div>
                </div>
                ''', unsafe_allow_html=True)

            # ── 🇺🇸 Cost Plus ──────────────────────────────────────────────────
            if best_costplus:
                st.markdown(f'''
                <div class="price-card costplus-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.25rem;">
                        <span style="color:#94a3b8;font-size:0.7rem;font-weight:600;">🇺🇸 Cost Plus Drugs</span>
                    </div>
                    <div class="price-value costplus-price">${costplus_total:.2f}</div>
                    <div style="color:#64748b;font-size:0.75rem;">
                        ${best_costplus:.4f}/unit × {quantity} + ${COSTPLUS_DISPENSING_FEE:.2f} flat fee
                    </div>
                </div>
                ''', unsafe_allow_html=True)
            else:
                st.markdown('''
                <div class="price-card" style="border-color:rgba(148,163,184,0.3);">
                    <span style="color:#94a3b8;font-size:0.7rem;font-weight:600;">🇺🇸 Cost Plus Drugs</span>
                    <div style="color:#64748b;font-size:1rem;margin-top:0.25rem;">Not Available</div>
                </div>
                ''', unsafe_allow_html=True)

            # ── 📊 US NDCs collapsible ──────────────────────────────────────────
            with st.expander(f"📊 {len(ndcs_with_pricing)} NDCs with Pricing", expanded=False):
                sorted_ndcs = sorted(ndcs_with_pricing, key=lambda n: n.get('nadac', float('inf')))
                rows = []
                for ndc in sorted_ndcs:
                    rows.append({
                        'NDC':                      ndc['name'],
                        'NADAC/Unit':               f"${ndc['nadac']:.4f}"             if ndc.get('nadac')    else '-',
                        f'NADAC (×{quantity})':     f"${ndc['nadac']*quantity:.2f}"    if ndc.get('nadac')    else '-',
                        'Cost Plus/Unit':           f"${ndc['costplus']:.4f}"          if ndc.get('costplus') else '-',
                        f'Cost Plus (×{quantity})': f"${ndc['costplus']*quantity:.2f}" if ndc.get('costplus') else '-',
                    })
                df = pd.DataFrame(rows)

                def highlight_best_us(row):
                    if row.name == 0:
                        return ['background-color:rgba(16,185,129,0.15);color:#34d399;font-weight:600'] * len(row)
                    return ['color:#e2e8f0'] * len(row)

                st.dataframe(df.style.apply(highlight_best_us, axis=1), width='stretch', hide_index=True)

            # ── 🇨🇦 Canadian Pricing ───────────────────────────────────────────
            if best_canadian:
                st.markdown(f'''
                <div class="price-card canadian-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.25rem;">
                        <span style="color:#94a3b8;font-size:0.7rem;font-weight:600;">🇨🇦 Canadian Pricing</span>
                        <span style="background:rgba(239,68,68,0.15);color:#f87171;padding:0.15rem 0.5rem;border-radius:12px;font-size:0.6rem;font-weight:600;">NATIONAL AVG</span>
                    </div>
                    <div class="price-value canadian-price">${canadian_total:.2f}</div>
                    <div style="color:#64748b;font-size:0.75rem;">
                        ${best_canadian:.4f}/unit × {quantity} + ${CANADIAN_DISPENSING_FEE:.2f} dispensing fee
                    </div>
                </div>
                ''', unsafe_allow_html=True)
            else:
                st.markdown('''
                <div class="price-card canadian-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.25rem;">
                        <span style="color:#94a3b8;font-size:0.7rem;font-weight:600;">🇨🇦 Canadian Pricing</span>
                    </div>
                    <div style="color:#64748b;font-size:1rem;margin-top:0.25rem;">Not Available</div>
                </div>
                ''', unsafe_allow_html=True)

            # ── 📋 Canadian DINs collapsible ────────────────────────────────────
            din_count = len(canadian_ndcs)
            with st.expander(f"📋 {din_count} DINs with Pricing", expanded=False):
                if canadian_ndcs:
                    sorted_dins = sorted(canadian_ndcs, key=lambda d: d.get('unit_price', float('inf')))
                    rows = []
                    for din in sorted_dins:
                        rows.append({
                            'DIN':                       din.get('din', din.get('name', '-')),
                            'Product':                   din.get('product_name', '-'),
                            'Unit Price (CAD)':          f"${din['unit_price']:.4f}"            if din.get('unit_price') else '-',
                            f'Total (×{quantity}) CAD':  f"${din['unit_price']*quantity:.2f}"   if din.get('unit_price') else '-',
                        })
                    df_din = pd.DataFrame(rows)

                    def highlight_best_ca(row):
                        if row.name == 0:
                            return ['background-color:rgba(239,68,68,0.15);color:#f87171;font-weight:600'] * len(row)
                        return ['color:#e2e8f0'] * len(row)

                    st.dataframe(df_din.style.apply(highlight_best_ca, axis=1), width='stretch', hide_index=True)
                else:
                    st.markdown('<div style="color:#64748b;font-size:0.8rem;padding:0.5rem 0;">No Canadian DIN data available for this product.</div>', unsafe_allow_html=True)

            # ── 🇲🇽 Mexican Pricing ────────────────────────────────────────────
            if mexican_price:
                st.markdown(f'''
                <div class="price-card mexican-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.25rem;">
                        <span style="color:#94a3b8;font-size:0.7rem;font-weight:600;">🇲🇽 Mexican Pricing</span>
                    </div>
                    <div class="price-value mexican-price">${mexican_total:.2f}</div>
                    <div style="color:#64748b;font-size:0.75rem;">
                        ${mexican_price:.4f}/unit × {quantity} + ${MEXICAN_DISPENSING_FEE:.2f} dispensing fee
                    </div>
                </div>
                ''', unsafe_allow_html=True)
            else:
                st.markdown('''
                <div class="price-card mexican-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.25rem;">
                        <span style="color:#94a3b8;font-size:0.7rem;font-weight:600;">🇲🇽 Mexican Pricing</span>
                    </div>
                    <div style="color:#64748b;font-size:1rem;margin-top:0.25rem;">Not Available</div>
                </div>
                ''', unsafe_allow_html=True)

        # ── Right column: package insert (unchanged) ───────────────────────────
        with right_col:
            if best_ndc.get('set_id'):
                st.markdown(f'''
                <div class="drug-info-header">
                    <div class="drug-info-name">{selected_product['name']}</div>
                    <div class="drug-info-setid">Set ID: {best_ndc['set_id']}</div>
                </div>
                ''', unsafe_allow_html=True)
                st.markdown('<div class="section-label">FDA Package Insert</div>', unsafe_allow_html=True)

                if package_data and package_data.get('sections'):
                    sections      = sorted(package_data['sections'], key=lambda x: x.get('section_index', 999))
                    section_names = [s.get('section_title') or s.get('title', f'Section {i+1}')
                                     for i, s in enumerate(sections)]
                    selected_section = st.selectbox('Section', section_names,
                                                    key='section_select', label_visibility='collapsed')
                    idx     = section_names.index(selected_section)
                    content = sections[idx].get('section_content') or sections[idx].get('content', 'No content')
                    st.markdown(f'''
                    <div style="background:rgba(30,41,59,0.6);border-radius:12px;padding:1rem;
                                margin-top:0.5rem;max-height:400px;overflow-y:auto;">
                        <pre style="white-space:pre-wrap;word-wrap:break-word;
                                    color:#e2e8f0;font-size:0.85rem;margin:0;">{content}</pre>
                    </div>
                    ''', unsafe_allow_html=True)
                else:
                    st.info('No package insert available for this product.')
            else:
                st.info('No Set ID available for package insert.')


# ── Pricing display ────────────────────────────────────────────────────────────
if selected_product:
    product_id = selected_product['id']

    need_data = (
        st.session_state.cached_product_id != product_id or
        product_id not in st.session_state.ndcs_cache
    )

    if need_data:
        render_pricing_skeleton()

        all_ndcs = fetch_product_ndcs(product_id)
        st.session_state.ndcs_cache[product_id] = all_ndcs

        seen, unique_ndcs = set(), []
        for ndc in all_ndcs:
            if ndc['id'] not in seen:
                seen.add(ndc['id'])
                unique_ndcs.append(ndc)

        ndcs_with_pricing = [n for n in unique_ndcs if n.get('nadac') is not None]

        if ndcs_with_pricing:
            best_ndc = min(ndcs_with_pricing, key=lambda n: n.get('nadac', float('inf')))
            if best_ndc.get('set_id'):
                st.session_state.package_cache[product_id] = fetch_package_insert(best_ndc['set_id'])

        st.session_state.cached_product_id = product_id
        st.rerun()

    # Render from cache
    all_ndcs = st.session_state.ndcs_cache.get(product_id, [])
    seen, unique_ndcs = set(), []
    for ndc in all_ndcs:
        if ndc['id'] not in seen:
            seen.add(ndc['id'])
            unique_ndcs.append(ndc)

    ndcs_with_pricing = [n for n in unique_ndcs if n.get('nadac') is not None]

    if ndcs_with_pricing:
        best_nadac    = min(n['nadac']    for n in ndcs_with_pricing if n.get('nadac'))
        best_costplus = min((n['costplus'] for n in ndcs_with_pricing if n.get('costplus')), default=None)
        best_ndc      = min(ndcs_with_pricing, key=lambda n: n.get('nadac', float('inf')))
        package_data  = st.session_state.package_cache.get(product_id)

        # ── Canadian / Mexican: wire up real data here when pipeline is ready ──
        # canadian_ndcs expects: [{'din': str, 'product_name': str, 'unit_price': float}, ...]
        # mexican_price expects:  float (best unit price in USD equivalent)
        canadian_ndcs = []
        mexican_price = None

        render_pricing_data(selected_product, ndcs_with_pricing,
                            best_nadac, best_costplus, best_ndc,
                            package_data, quantity,
                            canadian_ndcs=canadian_ndcs,
                            mexican_price=mexican_price)
    elif unique_ndcs:
        pricing_placeholder.warning(f"Found {len(unique_ndcs)} NDCs but none have NADAC pricing data.")
    else:
        pricing_placeholder.warning("No NDCs found for this product.")
