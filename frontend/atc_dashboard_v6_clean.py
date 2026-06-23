#!/usr/bin/env python3
"""
atc_dashboard_v6_clean.py

Streamlit dashboard for 299 drugs - no sidebar, clean layout.
"""
import streamlit as st
import pandas as pd
import json
import requests
import plotly.graph_objects as go
from pathlib import Path

st.set_page_config(
    page_title="Public Program Drug Pricing: US vs Canada",
    page_icon="💊",
    layout="wide",
    initial_sidebar_state="collapsed"
)

# Hide sidebar completely
st.markdown("""
<style>
[data-testid="stSidebar"] {display: none;}
</style>
""", unsafe_allow_html=True)

BASE = Path("/mnt/fast_raid/server_projects/Geo/graph_workshop")
MANIFEST_PATH = BASE / "data/raw_data/dashboard_preload_manifest_v2.json"

API_URL = 'https://testnet-api.geobrowser.io/graphql'
SPACE_ID = 'e8173628fb65f0957475a58933040614'
PROP_US_LABELER = "a1ddd4b931e743aa8a4bf3ae90dd89b5"
PROP_CA_LABELER = "6bcb4ebd7d334048be2750800b27cb14"

# Load manifest
@st.cache_data(ttl=3600)
def load_manifest():
    with open(MANIFEST_PATH) as f:
        return json.load(f)

def to_ndc11_hyphenated(ndc_code):
    if len(str(ndc_code)) == 11:
        return f"{str(ndc_code)[:5]}-{str(ndc_code)[5:9]}-{str(ndc_code)[9:]}"
    return str(ndc_code)

@st.cache_data(ttl=3600)
def fetch_ndc_labeler(ndc_code):
    ndc_formatted = to_ndc11_hyphenated(ndc_code)
    query = f'''
    {{
        entities(
            spaceId: "{SPACE_ID}",
            filter: {{ name: {{ eq: "{ndc_formatted}" }} }},
            first: 1
        ) {{
            nodes {{
                id
                values(filter: {{ propertyId: {{ eq: "{PROP_US_LABELER}" }} }}) {{
                    nodes {{ text }}
                }}
            }}
        }}
    }}
    '''
    try:
        res = requests.post(API_URL, json={'query': query}, timeout=5)
        data = res.json()
        nodes = data.get('data', {}).get('entities', {}).get('nodes', [])
        if nodes:
            values = nodes[0].get('values', {}).get('nodes', [])
            return values[0]['text'] if values else "Unknown"
        return "Not found"
    except:
        return "Error"

@st.cache_data(ttl=3600)
def fetch_din_labeler(din_code):
    query = f'''
    {{
        entities(
            spaceId: "{SPACE_ID}",
            filter: {{ name: {{ eq: "{din_code}" }} }},
            first: 1
        ) {{
            nodes {{
                id
                values(filter: {{ propertyId: {{ eq: "{PROP_CA_LABELER}" }} }}) {{
                    nodes {{ text }}
                }}
            }}
        }}
    }}
    '''
    try:
        res = requests.post(API_URL, json={'query': query}, timeout=5)
        data = res.json()
        nodes = data.get('data', {}).get('entities', {}).get('nodes', [])
        if nodes:
            values = nodes[0].get('values', {}).get('nodes', [])
            return values[0]['text'] if values else "Unknown"
        return "Not found"
    except:
        return "Error"

# Load data
manifest = load_manifest()
df = pd.DataFrame(manifest['drugs'])

# HEADER
st.title("💊 Public Program Drug Pricing: US vs Canada")
st.markdown(f"**{len(df)} drugs** with pricing from all 4 sources (NADAC, BC, NS, ODB)")

st.markdown("""
| 🇺🇸 US Source | 🇨🇦 Canadian Sources |
|--------------|---------------------|
| **NADAC** (Medicaid acquisition cost) | **BC**=BC PharmaCare, **NS**=Nova Scotia Pharmacare, **ODB**=Ontario Drug Benefit |
""")

# SUMMARY STATS
col1, col2, col3, col4 = st.columns(4)
ca_cheaper_count = (df['ca_cheaper'] == True).sum()
us_cheaper_count = (df['ca_cheaper'] == False).sum()
avg_spread = df['spread_percent'].mean()
median_spread = df['spread_percent'].median()

col1.metric("Total Drugs", len(df))
col2.metric("Canada Cheaper", f"{ca_cheaper_count} ({ca_cheaper_count/len(df)*100:.1f}%)")
col3.metric("US Cheaper", f"{us_cheaper_count} ({us_cheaper_count/len(df)*100:.1f}%)")
col4.metric("Median Spread", f"{median_spread:+.1f}%")

# MAIN TABLE
st.subheader("📊 Price Comparison Table")

display_df = df.copy()
display_df['us_price'] = display_df['us'].apply(lambda x: f"${x['nadac_price']:.2f}")
display_df['ca_price_usd'] = display_df['ca'].apply(lambda x: f"${x['best_price_usd']:.2f}")
display_df['ca_price_cad'] = display_df['ca'].apply(lambda x: f"${x['best_price_cad']:.2f}")
display_df['spread'] = display_df['spread_percent'].apply(lambda x: f"{x:+.1f}%")

table_df = display_df[['rank', 'name', 'tty', 'us_price', 'ca_price_usd', 'ca_price_cad', 'spread']].copy()
table_df.columns = ['Rank', 'Drug', 'Type', 'US (NADAC)', 'CA Best (USD)', 'CA Best (CAD)', 'Spread']

st.dataframe(
    table_df,
    column_config={
        'Rank': st.column_config.NumberColumn(width=60),
        'Drug': st.column_config.TextColumn(width=300),
        'Type': st.column_config.TextColumn(width=80),
        'US (NADAC)': st.column_config.TextColumn(width=100),
        'CA Best (USD)': st.column_config.TextColumn(width=120),
        'CA Best (CAD)': st.column_config.TextColumn(width=120),
        'Spread': st.column_config.TextColumn(width=100),
    },
    hide_index=True,
    use_container_width=True,
    height=400
)

# VISUALIZATIONS
st.markdown("---")
st.subheader("📈 Brand vs Generic Price Patterns")

# Extract prices for visualization
df['us_price_extracted'] = df['us'].apply(lambda x: x['nadac_price'])
df['ca_price_extracted'] = df['ca'].apply(lambda x: x['best_price_usd'])

# Separate brand vs generic
brand_df = df[df['tty'] == 'SBD']  # Brand-name drugs
generic_df = df[df['tty'] == 'SCD']  # Generic drugs

st.markdown(f"""
**Key Insight Discovered:**
- **Brand-name drugs (SBD)**: {len(brand_df)} drugs — Canada negotiates much lower prices via pCPA/PMPRB
- **Generic drugs (SCD)**: {len(generic_df)} drugs — US market competition often beats Canada's mandatory 25% pricing
""")

tab1, tab2, tab3 = st.tabs(["Brand vs Generic Spreads", "Brand Drugs Detail", "Generic Drugs Detail"])

with tab1:
    from plotly.subplots import make_subplots
    
    fig = make_subplots(
        rows=1, cols=2,
        subplot_titles=(
            f'Brand-Name Drugs (SBD)<br>n={len(brand_df)}<br>Canada usually cheaper',
            f'Generic Drugs (SCD)<br>n={len(generic_df)}<br>US usually cheaper'
        ),
        shared_yaxes=True  # Fixed: was shared_yaxis
    )
    
    # Brand drugs histogram
    if len(brand_df) > 0:
        fig.add_trace(
            go.Histogram(
                x=brand_df['spread_percent'],
                nbinsx=30,
                name='Brand Drugs',
                marker_color='#d62728',
                opacity=0.75
            ),
            row=1, col=1
        )
        
        # Add median line
        brand_median = brand_df['spread_percent'].median()
        fig.add_vline(
            x=brand_median, 
            line_dash="dash", 
            line_color="darkred",
            annotation_text=f"Median: {brand_median:.1f}%",
            row=1, col=1
        )
    
    # Generic drugs histogram
    if len(generic_df) > 0:
        fig.add_trace(
            go.Histogram(
                x=generic_df['spread_percent'],
                nbinsx=30,
                name='Generic Drugs',
                marker_color='#2ca02c',
                opacity=0.75
            ),
            row=1, col=2
        )
        
        # Add median line
        generic_median = generic_df['spread_percent'].median()
        fig.add_vline(
            x=generic_median, 
            line_dash="dash", 
            line_color="darkgreen",
            annotation_text=f"Median: {generic_median:.1f}%",
            row=1, col=2
        )
    
    # Add zero line to both
    fig.add_vline(x=0, line_color="black", line_width=2, row=1, col=1)
    fig.add_vline(x=0, line_color="black", line_width=2, row=1, col=2)
    
    fig.update_layout(
        title_text="Price Spread Distribution: Brand vs Generic Drugs",
        showlegend=False,
        height=500
    )
    
    fig.update_xaxes(title_text="Spread % (vs US NADAC)", row=1, col=1)
    fig.update_xaxes(title_text="Spread % (vs US NADAC)", row=1, col=2)
    fig.update_yaxes(title_text="Number of Drugs", row=1, col=1)
    
    st.plotly_chart(fig, width='stretch')  # Fixed: use width instead of use_container_width
    
    # Summary stats below chart
    col1, col2 = st.columns(2)
    
    with col1:
        st.markdown("**Brand-Name Drugs (SBD)**")
        if len(brand_df) > 0:
            ca_cheaper_brand = (brand_df['ca_cheaper'] == True).sum()
            brand_pct = ca_cheaper_brand / len(brand_df) * 100
            st.markdown(f"• Canada cheaper: **{ca_cheaper_brand}/{len(brand_df)}** ({brand_pct:.1f}%)")
            st.markdown(f"• Median spread: **{brand_df['spread_percent'].median():.1f}%**")
            st.markdown(f"• Avg US price: ${brand_df['us_price_extracted'].mean():.2f}")
            st.markdown(f"• Avg CA price: ${brand_df['ca_price_extracted'].mean():.2f}")
            
            # Show top 3 brand savings
            st.markdown("**Top Canadian Savings:**")
            top_brand = brand_df.nsmallest(3, 'spread_percent')[['name', 'spread_percent']]
            for _, row in top_brand.iterrows():
                st.markdown(f"  • {row['name'][:30]}: {row['spread_percent']:.1f}%")
    
    with col2:
        st.markdown("**Generic Drugs (SCD)**")
        if len(generic_df) > 0:
            us_cheaper_generic = (generic_df['ca_cheaper'] == False).sum()
            generic_pct = us_cheaper_generic / len(generic_df) * 100
            st.markdown(f"• US cheaper: **{us_cheaper_generic}/{len(generic_df)}** ({generic_pct:.1f}%)")
            st.markdown(f"• Median spread: **{generic_df['spread_percent'].median():.1f}%**")
            st.markdown(f"• Avg US price: ${generic_df['us_price_extracted'].mean():.2f}")
            st.markdown(f"• Avg CA price: ${generic_df['ca_price_extracted'].mean():.2f}")
            
            # Show top 3 US savings
            st.markdown("**Top US Savings:**")
            top_generic = generic_df.nlargest(3, 'spread_percent')[['name', 'spread_percent']]
            for _, row in top_generic.iterrows():
                st.markdown(f"  • {row['name'][:30]}: +{row['spread_percent']:.1f}%")

with tab2:
    # Brand drugs detail
    if len(brand_df) > 0:
        st.markdown("### Brand-Name Drugs: Price Comparison")
        
        fig2 = go.Figure()
        sorted_brand = brand_df.sort_values('us_price_extracted').reset_index(drop=True)
        
        fig2.add_trace(go.Scatter(
            x=list(range(len(sorted_brand))),
            y=sorted_brand['us_price_extracted'],
            name='US (NADAC)',
            mode='lines+markers',
            line=dict(color='#1f77b4', width=2)
        ))
        
        fig2.add_trace(go.Scatter(
            x=list(range(len(sorted_brand))),
            y=sorted_brand['ca_price_extracted'],
            name='Canada Best (USD)',
            mode='lines+markers',
            line=dict(color='#ff7f0e', width=2)
        ))
        
        fig2.update_layout(
            title=f"Brand-Name Drugs: US vs Canada Prices (n={len(brand_df)})",
            xaxis_title="Drug Rank",
            yaxis_title="Unit Price (USD)",
            yaxis_type="log",
            height=450
        )
        
        st.plotly_chart(fig2, width='stretch')
        
        st.info("💡 **Why Canada wins on brands:** Government negotiation via pCPA/PMPRB caps prices. BC's LCA policy even caps brand reimbursement at generic prices ($0.7175 for Xarelto vs $2.87 brand price).")
    else:
        st.warning("No brand-name drugs (SBD) in dataset")

with tab3:
    # Generic drugs detail
    if len(generic_df) > 0:
        st.markdown("### Generic Drugs: Price Comparison")
        
        fig3 = go.Figure()
        sorted_generic = generic_df.sort_values('us_price_extracted').reset_index(drop=True)
        
        fig3.add_trace(go.Scatter(
            x=list(range(len(sorted_generic))),
            y=sorted_generic['us_price_extracted'],
            name='US (NADAC)',
            mode='lines+markers',
            line=dict(color='#1f77b4', width=2)
        ))
        
        fig3.add_trace(go.Scatter(
            x=list(range(len(sorted_generic))),
            y=sorted_generic['ca_price_extracted'],
            name='Canada Best (USD)',
            mode='lines+markers',
            line=dict(color='#ff7f0e', width=2)
        ))
        
        fig3.update_layout(
            title=f"Generic Drugs: US vs Canada Prices (n={len(generic_df)})",
            xaxis_title="Drug Rank",
            yaxis_title="Unit Price (USD)",
            yaxis_type="log",
            height=450
        )
        
        st.plotly_chart(fig3, width='stretch')
        
        st.info("💡 **Why US wins on generics:** Market competition drives prices down. Canada's mandatory 25% generic pricing (Tiered Pricing Framework) can't match US competitive pricing for some drugs.")
    else:
        st.warning("No generic drugs (SCD) in dataset")

# TOP INSIGHTS
st.markdown("---")
st.subheader("🔍 Key Insights")

col1, col2 = st.columns(2)

with col1:
    st.markdown("**Biggest Canadian Savings**")
    top_ca_savings = df.nsmallest(5, 'spread_percent')[['name', 'spread_percent', 'us_price_extracted', 'ca_price_extracted']]
    for _, row in top_ca_savings.iterrows():
        st.markdown(f"• {row['name'][:40]}: **{row['spread_percent']:+.1f}%** (${row['us_price_extracted']:.2f} → ${row['ca_price_extracted']:.2f})")

with col2:
    st.markdown("**Biggest US Savings**")
    top_us_savings = df.nlargest(5, 'spread_percent')[['name', 'spread_percent', 'us_price_extracted', 'ca_price_extracted']]
    for _, row in top_us_savings.iterrows():
        st.markdown(f"• {row['name'][:40]}: **{row['spread_percent']:+.1f}%** (${row['us_price_extracted']:.2f} → ${row['ca_price_extracted']:.2f})")

# DETAIL VIEW
st.markdown("---")
st.subheader("🔎 Detailed Drug View")

selected_drug = st.selectbox("Select drug for details", df['name'].tolist())

if selected_drug:
    drug_data = df[df['name'] == selected_drug].iloc[0]
    
    col1, col2 = st.columns(2)
    
    with col1:
        st.markdown("### 🇺🇸 United States")
        us = drug_data['us']
        st.markdown(f"**Product:** {us['product_name']}")
        st.markdown(f"**RxCUI:** {drug_data['rxcui']}")
        st.markdown(f"**NADAC Price:** ${us['nadac_price']:.4f}")
        st.markdown(f"**Ingredient:** {us['ingredient_name']}")
        
        st.markdown("**NDCs:**")
        for ndc in us['ndcs'][:5]:
            labeler = fetch_ndc_labeler(ndc)
            st.markdown(f"  • {ndc} — {labeler}")
    
    with col2:
        st.markdown("### 🇨🇦 Canada")
        ca = drug_data['ca']
        st.markdown(f"**Product:** {ca['product_name']}")
        st.markdown(f"**Related RxCUI:** {ca['related_rxcui']}")
        st.markdown(f"**Best Price:** ${ca['best_price_usd']:.4f} USD / ${ca['best_price_cad']:.4f} CAD")
        st.markdown(f"**ATC:** {ca['atc']}")
        
        st.markdown("**Prices by Province:**")
        st.markdown(f"  • BC: ${ca['bc_price']:.4f}")
        st.markdown(f"  • NS: ${ca['ns_price']:.4f}")
        st.markdown(f"  • ODB: ${ca['odb_price']:.4f}")
        
        st.markdown("**DINs:**")
        for din in ca['dins'][:5]:
            labeler = fetch_din_labeler(din)
            st.markdown(f"  • {din} — {labeler}")
    
    st.markdown("---")
    spread = drug_data['spread_percent']
    if drug_data['ca_cheaper']:
        st.success(f"🇨🇦 **Canada is cheaper by {abs(spread):.1f}%** — Ontario taxpayers save ${abs(us['nadac_price'] - ca['best_price_usd']):.2f} per unit vs US Medicaid")
    else:
        st.error(f"🇺🇸 **US is cheaper by {abs(spread):.1f}%** — US Medicaid pays ${abs(us['nadac_price'] - ca['best_price_usd']):.2f} less per unit")

# FOOTER
st.markdown("---")
st.markdown("""
**Data Sources:** US NADAC (Medicaid) | BC PharmaCare | NS Pharmacare | Ontario ODB  
*Prices represent unit costs paid by public programs before pharmacy markup and dispensing fees.*  
*Last updated: 2026-06-07*
""")
