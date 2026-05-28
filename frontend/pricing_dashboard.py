import streamlit as st
import requests
import pandas as pd

# Page config
st.set_page_config(
    page_title="Drug Pricing",
    page_icon="💊",
    layout="wide",
    initial_sidebar_state="collapsed"
)

# Dark theme CSS
st.markdown("""
<style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
    
    .stApp {
        background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%);
        font-family: 'Inter', sans-serif;
    }
    
    .main .block-container { 
        padding-top: 2rem !important;
    }
    
    div[data-testid="stVerticalBlock"] > div {
        gap: 0.5rem !important;
    }
    
    .stSelectbox > div > div {
        background: #1e293b !important;
        border: 1px solid #475569 !important;
        border-radius: 12px !important;
        color: #f1f5f9 !important;
    }
    
    .stSelectbox > div > div > div {
        color: #f1f5f9 !important;
    }
    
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
    }
    
    .nadac-card {
        border-color: rgba(16, 185, 129, 0.4) !important;
    }
    
    .costplus-card {
        border-color: rgba(59, 130, 246, 0.4) !important;
    }
    
    .price-value {
        font-size: 1.75rem;
        font-weight: 800;
    }
    
    .nadac-price { color: #34d399 !important; }
    .costplus-price { color: #60a5fa !important; }
    
    header, .stDeployButton { visibility: hidden !important; }
    footer { visibility: hidden !important; }
    #MainMenu { visibility: hidden !important; }
    
    /* Dark table styling */
    .stDataFrame {
        background: transparent !important;
    }
    
    .stDataFrame table {
        background: rgba(30, 41, 59, 0.6) !important;
    }
    
    .stDataFrame thead th {
        background: rgba(16, 185, 129, 0.3) !important;
        color: #34d399 !important;
        font-weight: 600 !important;
        text-transform: uppercase !important;
        font-size: 0.75rem !important;
    }
    
    .stDataFrame tbody td {
        background: transparent !important;
        color: #e2e8f0 !important;
    }
    
    .stDataFrame tbody tr:hover td {
        background: rgba(51, 65, 85, 0.5) !important;
    }
    
    /* Expander styling */
    .streamlit-expanderHeader {
        background: rgba(30, 41, 59, 0.6) !important;
        border-radius: 8px !important;
        font-weight: 600 !important;
        color: #e2e8f0 !important;
    }
    
    .streamlit-expanderContent {
        background: transparent !important;
    }
    
    /* Drug info header */
    .drug-info-header {
        background: rgba(30, 41, 59, 0.4);
        border-radius: 8px;
        padding: 0.75rem 1rem;
        margin-bottom: 0.75rem;
        border-left: 3px solid #60a5fa;
    }
    
    .drug-info-name {
        color: #f1f5f9;
        font-size: 1rem;
        font-weight: 600;
        margin-bottom: 0.25rem;
    }
    
    .drug-info-setid {
        color: #64748b;
        font-size: 0.75rem;
        font-family: monospace;
    }
    
    /* Section label */
    .section-label {
        color: #94a3b8;
        font-size: 0.75rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 0.5rem;
    }
    
    /* Skeleton shimmer loader */
    .skeleton-container {
        margin-top: 1.5rem;
    }
    
    .skeleton-loader {
        display: flex;
        gap: 1.5rem;
    }
    
    .skeleton-column {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
    }
    
    .skeleton-card {
        height: 90px;
        background: linear-gradient(90deg, 
            rgba(30, 41, 59, 0.6) 0%, 
            rgba(51, 65, 85, 0.8) 50%, 
            rgba(30, 41, 59, 0.6) 100%);
        background-size: 200% 100%;
        animation: shimmer 1.5s ease-in-out infinite;
        border-radius: 12px;
        border: 1px solid rgba(71, 85, 105, 0.4);
    }
    
    .skeleton-card.small {
        height: 70px;
    }
    
    .skeleton-card.large {
        height: 300px;
    }
    
    @keyframes shimmer {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
    }
    
    /* Inline skeleton for dropdown placeholder */
    .skeleton-dropdown-inline {
        height: 38px;
        background: linear-gradient(90deg, 
            rgba(30, 41, 59, 0.6) 0%, 
            rgba(51, 65, 85, 0.8) 50%, 
            rgba(30, 41, 59, 0.6) 100%);
        background-size: 200% 100%;
        animation: shimmer 1.5s ease-in-out infinite;
        border-radius: 12px;
        border: 1px solid rgba(71, 85, 105, 0.4);
    }
    
    .skeleton-label {
        color: #94a3b8;
        font-size: 0.8rem;
        font-weight: 600;
        margin-bottom: 0.5rem;
    }
</style>
""", unsafe_allow_html=True)

# Constants
SPACE_ID = 'e8173628fb65f0957475a58933040614'
API_URL = 'https://testnet-api.geobrowser.io/graphql'
PACKAGE_API_URL = 'http://localhost:8003'
COSTPLUS_DISPENSING_FEE = 5.00

# Type IDs
TYPE_IDS = {
    'IN': 'b1bb9b33cdd247dfaf02ad98506c39eb',
    'SCD': 'a844e0f3a48d4e82b234da893aee4291',
    'SBD': '2033a9f3942a4c828dcdfe0411609450',
}

# Property IDs
PROPERTY_IDS = {
    'NADAC_UNIT_PRICE': '866fe5eeda584f1aba92522cfeccfac0',
    'COST_PLUS_UNIT_PRICE': 'a8c3eeb8f1ba45fca53094ccbe77351d',
    'SPL_SET_ID': '97ad7e68cb4547b281655b9666958b45',
}


def fetch_graphql(query):
    """Helper for GraphQL queries"""
    try:
        res = requests.post(API_URL, json={'query': query})
        data = res.json()
        if 'errors' in data:
            st.error(f"GraphQL error: {data['errors'][0].get('message', 'Unknown error')}")
            return None
        return data.get('data')
    except Exception as e:
        st.error(f"Request error: {e}")
        return None


@st.cache_data(ttl=300, show_spinner=False)
def fetch_ingredients():
    """Fetch all ingredients from graph"""
    query = f'''
    {{
        entitiesConnection(
            spaceId: "{SPACE_ID}",
            typeId: "{TYPE_IDS['IN']}",
            first: 1000
        ) {{
            edges {{ node {{ id name }} }}
        }}
    }}
    '''
    data = fetch_graphql(query)
    if not data:
        return []
    ingredients = [e['node'] for e in data['entitiesConnection']['edges']]
    return sorted(ingredients, key=lambda x: x['name'])


@st.cache_data(ttl=300, show_spinner=False)
def fetch_all_products():
    """Fetch ALL SCDs and SBDs (paginated)"""
    all_products = []
    
    # Fetch SCDs
    cursor = None
    has_more = True
    while has_more:
        after_param = f', after: "{cursor}"' if cursor else ''
        query = f'''
        {{
            entitiesConnection(
                spaceId: "{SPACE_ID}",
                typeId: "{TYPE_IDS['SCD']}",
                first: 1000{after_param}
            ) {{
                edges {{ node {{ id name }} }}
                pageInfo {{ hasNextPage endCursor }}
            }}
        }}
        '''
        data = fetch_graphql(query)
        if not data:
            break
        edges = data['entitiesConnection']['edges']
        for e in edges:
            all_products.append({'id': e['node']['id'], 'name': e['node']['name'], 'type': 'SCD'})
        has_more = data['entitiesConnection']['pageInfo']['hasNextPage']
        cursor = data['entitiesConnection']['pageInfo'].get('endCursor')
    
    # Fetch SBDs
    cursor = None
    has_more = True
    while has_more:
        after_param = f', after: "{cursor}"' if cursor else ''
        query = f'''
        {{
            entitiesConnection(
                spaceId: "{SPACE_ID}",
                typeId: "{TYPE_IDS['SBD']}",
                first: 1000{after_param}
            ) {{
                edges {{ node {{ id name }} }}
                pageInfo {{ hasNextPage endCursor }}
            }}
        }}
        '''
        data = fetch_graphql(query)
        if not data:
            break
        edges = data['entitiesConnection']['edges']
        for e in edges:
            all_products.append({'id': e['node']['id'], 'name': e['node']['name'], 'type': 'SBD'})
        has_more = data['entitiesConnection']['pageInfo']['hasNextPage']
        cursor = data['entitiesConnection']['pageInfo'].get('endCursor')
    
    return all_products


def fetch_product_ndcs(product_id):
    """Fetch NDCs with pricing for a product"""
    query = f'''
    {{
        entity(id: "{product_id}") {{
            id
            name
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
    
    product = data['entity']
    
    # Find NDC relations
    ndc_relations = [
        rel for rel in product['relations']['nodes']
        if rel['type']['name'] == 'NDCs'
    ]
    
    all_ndcs = []
    for rel in ndc_relations:
        ndc_id = rel['toEntity']['id']
        ndc_name = rel['toEntity']['name']
        
        # Query NDC for values
        ndc_query = f'''
        {{
            entity(id: "{ndc_id}") {{
                id
                name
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
        
        ndc_entity = ndc_data['entity']
        values = ndc_entity.get('values', {}).get('nodes', [])
        
        nadac_val = next((v['float'] for v in values if v['property']['id'] == PROPERTY_IDS['NADAC_UNIT_PRICE']), None)
        costplus_val = next((v['float'] for v in values if v['property']['id'] == PROPERTY_IDS['COST_PLUS_UNIT_PRICE']), None)
        set_id = next((v['text'] for v in values if v['property']['id'] == PROPERTY_IDS['SPL_SET_ID']), None)
        
        all_ndcs.append({
            'id': ndc_id,
            'name': ndc_name,
            'nadac': nadac_val,
            'costplus': costplus_val,
            'set_id': set_id
        })
    
    return all_ndcs


@st.cache_data(ttl=300, show_spinner=False)
def fetch_package_insert(set_id):
    """Fetch package insert from Redis-backed API"""
    try:
        res = requests.get(f"{PACKAGE_API_URL}/drug/{set_id}")
        if res.ok:
            return res.json()
    except:
        pass
    return None


# --- MAIN APP ---

# Initialize session state for caching products, NDCs, and package data
if 'products_cache' not in st.session_state:
    st.session_state.products_cache = None
if 'cached_ingredient_id' not in st.session_state:
    st.session_state.cached_ingredient_id = None
if 'ndcs_cache' not in st.session_state:
    st.session_state.ndcs_cache = {}
if 'package_cache' not in st.session_state:
    st.session_state.package_cache = {}
if 'cached_product_id' not in st.session_state:
    st.session_state.cached_product_id = None

# Fetch ingredients (cached, silent)
ingredients = fetch_ingredients()

# Layout
col1, col2, col3 = st.columns([2, 2, 1])

with col1:
    ingredient_names = ['Select...'] + [i['name'] for i in ingredients]
    selected_ingredient_name = st.selectbox(
        "Ingredient",
        ingredient_names,
        key='ingredient_select'
    )
    
    selected_ingredient = None
    if selected_ingredient_name and selected_ingredient_name != 'Select...':
        selected_ingredient = next((i for i in ingredients if i['name'] == selected_ingredient_name), None)

with col2:
    if selected_ingredient:
        # Check if we need to load products for this ingredient
        current_ingredient_id = selected_ingredient['id']
        need_products = (
            st.session_state.products_cache is None or
            st.session_state.cached_ingredient_id != current_ingredient_id
        )
        
        if need_products:
            # Show skeleton placeholder in place of dropdown
            st.markdown('''
            <div class="skeleton-label">Product</div>
            <div class="skeleton-dropdown-inline"></div>
            ''', unsafe_allow_html=True)
            
            # Load products
            st.session_state.products_cache = fetch_all_products()
            st.session_state.cached_ingredient_id = current_ingredient_id
            st.session_state.cached_product_id = None  # Reset product selection
            st.rerun()
        else:
            # Use cached products
            all_products = st.session_state.products_cache
            
            # Filter products by ingredient name
            ingredient_lower = selected_ingredient['name'].lower()
            filtered_products = [
                p for p in all_products 
                if ingredient_lower in p['name'].lower()
            ]
            
            product_names = ['Select...'] + [
                f"{p['name']} [{p['type']}]" if p['type'] == 'SBD' else p['name']
                for p in sorted(filtered_products, key=lambda x: x['name'])
            ]
            
            selected_product_name = st.selectbox(
                "Product",
                product_names,
                key='product_select'
            )
            
            selected_product = None
            if selected_product_name and selected_product_name != 'Select...':
                actual_name = selected_product_name.split(' [')[0] if ' [' in selected_product_name else selected_product_name
                selected_product = next((p for p in filtered_products if p['name'] == actual_name), None)
    else:
        st.selectbox("Product", ['Select ingredient first...'], disabled=True, key='product_select_disabled')
        selected_product = None
        st.session_state.products_cache = None
        st.session_state.cached_ingredient_id = None
        st.session_state.cached_product_id = None

with col3:
    quantity = st.number_input(
        "Qty",
        min_value=1,
        max_value=1000,
        value=30,
        step=1
    )

# Use st.empty() as a clearable placeholder for pricing content
pricing_placeholder = st.empty()


def render_pricing_skeleton():
    """Render the skeleton loader"""
    pricing_placeholder.markdown('''
    <div class="skeleton-container">
        <div class="skeleton-loader">
            <div class="skeleton-column">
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


def render_pricing_data(selected_product, ndcs_with_pricing, best_nadac, best_costplus, best_ndc, package_data, quantity):
    """Render the pricing data"""
    nadac_total = best_nadac * quantity
    costplus_total = (best_costplus * quantity + COSTPLUS_DISPENSING_FEE) if best_costplus else None
    
    with pricing_placeholder.container():
        st.markdown("---")
        
        # Two-column layout: Pricing on left, Drug Info on right
        left_col, right_col = st.columns([1, 1])
        
        # === LEFT COLUMN: Pricing ===
        with left_col:
            # NADAC card
            st.markdown(f'''
            <div class="price-card nadac-card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.25rem;">
                    <span style="color: #94a3b8; font-size: 0.7rem; font-weight: 600;">CMS NADAC</span>
                    <span style="background: rgba(16, 185, 129, 0.15); color: #34d399; padding: 0.15rem 0.5rem; border-radius: 12px; font-size: 0.6rem; font-weight: 600;">NATIONAL AVG</span>
                </div>
                <div class="price-value nadac-price">${nadac_total:.2f}</div>
                <div style="color: #64748b; font-size: 0.75rem;">
                    ${best_nadac:.4f}/unit × {quantity}
                </div>
            </div>
            ''', unsafe_allow_html=True)
            
            # Cost Plus card
            if best_costplus:
                st.markdown(f'''
                <div class="price-card costplus-card">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.25rem;">
                        <span style="color: #94a3b8; font-size: 0.7rem; font-weight: 600;">Cost Plus Drugs</span>
                    </div>
                    <div class="price-value costplus-price">${costplus_total:.2f}</div>
                    <div style="color: #64748b; font-size: 0.75rem;">
                        ${best_costplus:.4f}/unit × {quantity} + ${COSTPLUS_DISPENSING_FEE:.2f} Flat Fee
                    </div>
                </div>
                ''', unsafe_allow_html=True)
            else:
                st.markdown('''
                <div class="price-card" style="border-color: rgba(148, 163, 184, 0.3);">
                    <span style="color: #94a3b8; font-size: 0.7rem; font-weight: 600;">Cost Plus Drugs</span>
                    <div style="color: #64748b; font-size: 1rem; margin-top: 0.25rem;">Not Available</div>
                </div>
                ''', unsafe_allow_html=True)
            
            # NDC table - collapsible
            with st.expander(f"📊 {len(ndcs_with_pricing)} NDCs with Pricing", expanded=False):
                # Sort by NADAC price
                sorted_ndcs = sorted(ndcs_with_pricing, key=lambda n: n.get('nadac', float('inf')))
                
                # Build dataframe
                rows = []
                for ndc in sorted_ndcs:
                    rows.append({
                        'NDC': ndc['name'],
                        'NADAC/Unit': f"${ndc['nadac']:.4f}" if ndc.get('nadac') else "-",
                        f'NADAC (Qty: {quantity})': f"${ndc['nadac'] * quantity:.2f}" if ndc.get('nadac') else "-",
                        'Cost Plus/Unit': f"${ndc['costplus']:.4f}" if ndc.get('costplus') else "-",
                        f'Cost Plus (Qty: {quantity})': f"${ndc['costplus'] * quantity:.2f}" if ndc.get('costplus') else "-",
                    })
                
                df = pd.DataFrame(rows)
                
                # Highlight best price row
                def highlight_best(row):
                    if row.name == 0:
                        return ['background-color: rgba(16, 185, 129, 0.15); color: #34d399; font-weight: 600'] * len(row)
                    return ['color: #e2e8f0'] * len(row)
                
                styled_df = df.style.apply(highlight_best, axis=1)
                
                st.dataframe(
                    styled_df,
                    width='stretch',
                    hide_index=True
                )
        
        # === RIGHT COLUMN: Drug Info & Package Insert ===
        with right_col:
            if best_ndc.get('set_id'):
                # Drug info header
                st.markdown(f'''
                <div class="drug-info-header">
                    <div class="drug-info-name">{selected_product['name']}</div>
                    <div class="drug-info-setid">Set ID: {best_ndc['set_id']}</div>
                </div>
                ''', unsafe_allow_html=True)
                
                st.markdown('<div class="section-label">FDA Package Insert</div>', unsafe_allow_html=True)
                
                if package_data and package_data.get('sections'):
                    sections = sorted(package_data['sections'], key=lambda x: x.get('section_index', 999))
                    
                    section_names = [s.get('section_title') or s.get('title', f'Section {i+1}') for i, s in enumerate(sections)]
                    selected_section = st.selectbox("Section", section_names, key='section_select', label_visibility='collapsed')
                    
                    selected_idx = section_names.index(selected_section)
                    content = sections[selected_idx].get('section_content') or sections[selected_idx].get('content', 'No content')
                    
                    st.markdown(f'''
                    <div style="background: rgba(30, 41, 59, 0.6); border-radius: 12px; padding: 1rem; margin-top: 0.5rem; max-height: 400px; overflow-y: auto;">
                        <pre style="white-space: pre-wrap; word-wrap: break-word; color: #e2e8f0; font-size: 0.85rem; margin: 0;">{content}</pre>
                    </div>
                    ''', unsafe_allow_html=True)
                else:
                    st.info("No package insert available for this product.")
            else:
                st.info("No Set ID available for package insert.")


# Pricing display logic
if selected_product:
    product_id = selected_product['id']
    
    # Check if we need to load NDC/package data for this product
    need_data = (
        st.session_state.cached_product_id != product_id or
        product_id not in st.session_state.ndcs_cache
    )
    
    if need_data:
        # Show skeleton immediately (this clears the placeholder first)
        render_pricing_skeleton()
        
        # Fetch NDCs
        all_ndcs = fetch_product_ndcs(product_id)
        st.session_state.ndcs_cache[product_id] = all_ndcs
        
        # Deduplicate
        seen_ids = set()
        unique_ndcs = []
        for ndc in all_ndcs:
            if ndc['id'] not in seen_ids:
                seen_ids.add(ndc['id'])
                unique_ndcs.append(ndc)
        
        ndcs_with_pricing = [n for n in unique_ndcs if n.get('nadac') is not None]
        
        # Fetch package insert and cache it
        if ndcs_with_pricing:
            best_ndc = min(ndcs_with_pricing, key=lambda n: n.get('nadac', float('inf')))
            if best_ndc.get('set_id'):
                st.session_state.package_cache[product_id] = fetch_package_insert(best_ndc['set_id'])
        
        st.session_state.cached_product_id = product_id
        
        # Rerun to render data
        st.rerun()
    
    # Get cached data
    all_ndcs = st.session_state.ndcs_cache.get(product_id, [])
    
    # Deduplicate NDCs
    seen_ids = set()
    unique_ndcs = []
    for ndc in all_ndcs:
        if ndc['id'] not in seen_ids:
            seen_ids.add(ndc['id'])
            unique_ndcs.append(ndc)
    
    ndcs_with_pricing = [n for n in unique_ndcs if n.get('nadac') is not None]
    
    if ndcs_with_pricing:
        # Find best prices
        best_nadac = min(n['nadac'] for n in ndcs_with_pricing if n.get('nadac'))
        best_costplus = min((n['costplus'] for n in ndcs_with_pricing if n.get('costplus')), default=None)
        
        # Best NDC for package insert
        best_ndc = min(ndcs_with_pricing, key=lambda n: n.get('nadac', float('inf')))
        
        # Get cached package data
        package_data = st.session_state.package_cache.get(product_id)
        
        # Render pricing data
        render_pricing_data(selected_product, ndcs_with_pricing, best_nadac, best_costplus, best_ndc, package_data, quantity)
        
    elif unique_ndcs:
        pricing_placeholder.warning(f"Found {len(unique_ndcs)} NDCs but none have NADAC pricing data.")
    else:
        pricing_placeholder.warning("No NDCs found for this product.")
