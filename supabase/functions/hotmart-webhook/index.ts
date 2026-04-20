import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

Deno.serve(async (req: Request) => {
  console.log("=== [WEBHOOK] Chamada recebida! ===")

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*' } })
  }

  try {
    const rawBody = await req.text();
    let body;
    try {
      body = JSON.parse(rawBody);
    } catch {
      const params = new URLSearchParams(rawBody);
      body = Object.fromEntries(params.entries());
    }

    const eventData = body.data || body;

    // 1. Captura o ID da Hotmart (aceitando o zero)
    const hotmartProductId = 
      eventData.product?.id ?? 
      eventData.hproduct_id ?? 
      eventData.product_id ?? 
      eventData.id ??
      body.product_id ?? 
      body.hproduct_id;

    const email = eventData.buyer?.email || eventData.email || body.email;
    const status = eventData.purchase?.status || eventData.status || body.status;

    console.log(`Resultado da busca -> ID: ${hotmartProductId} | Email: ${email} | Status: ${status}`);

    if (status === 'APPROVED' || status === 'COMPLETE' || status === 'approved') {
      const supabase = createClient(
        Deno.env.get('PROJECT_URL') ?? '',
        Deno.env.get('PRIVATE_SERVICE_KEY') ?? '' 
      )

      let targetId = null;
      let targetTable = '';

      // Busca nos Combos
      const { data: pkg } = await supabase
        .from('packages')
        .select('id')
        .eq('hotmart_id', String(hotmartProductId))
        .single();

      if (pkg) {
        targetId = pkg.id;
        targetTable = 'user_packages';
      } else {
        // Busca nos Livros
        const { data: doc } = await supabase
          .from('documents')
          .select('id')
          .eq('hotmart_id', String(hotmartProductId))
          .single();
        
        if (doc) {
          targetId = doc.id;
          targetTable = 'user_access';
        }
      }

      if (!targetId) {
        console.error(`❌ Produto ${hotmartProductId} não mapeado no banco.`);
        return new Response("Product not mapped", { status: 404 });
      }

      // Busca o perfil do usuário
      const { data: user } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', email)
        .single();

      if (user) {
        console.log(`✅ Usuário encontrado. Liberando na ${targetTable}...`);
        const insertData = targetTable === 'user_packages' 
          ? { user_id: user.id, package_id: targetId }
          : { user_id: user.id, document_id: targetId };

        await supabase.from(targetTable).upsert(insertData);
      } else {
        // 🚀 SALVANDO NA ESPERA (Tabela Nova)
        console.log(`⏳ E-mail ${email} não encontrado. Salvando na espera...`);
        const { error: pendingError } = await supabase.from('pending_access').insert({ 
          email: email, 
          item_id: targetId,
          item_type: targetTable === 'user_packages' ? 'package' : 'document'
        });

        if (pendingError) console.error("❌ Erro ao salvar pending:", pendingError.message);
        else console.log("✅ Gravado em pending_access!");
      }
    }

    return new Response(JSON.stringify({ received: true }), { status: 200 });

  } catch (err: any) {
    console.error("❌ ERRO CRÍTICO:", err.message);
    return new Response(JSON.stringify({ error: err.message }), { status: 400 });
  }
})