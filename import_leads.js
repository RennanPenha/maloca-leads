const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://zefedzsjrtxbrmggtevz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InplZmVkenNqcnR4YnJtZ2d0ZXZ6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3ODE4NzcxNiwiZXhwIjoyMDkzNzYzNzE2fQ.yUQiDLYWaDM3zqNFcoIv8uTRFnSjiD0mzB2FW42MGRw';
const supabase = createClient(supabaseUrl, supabaseKey);

const rawData = `
	São Paulo Capital						
	Nome	Endereço	Estado	Cidade	Bairro	Telefone	E-mail
	Sesc Vila Mariana	Rua Pelotas, 141	São Paulo	São Paulo	Vila Mariana	(11) 5080-3000	
	Sesc 14 bis	R. Dr. Plínio Barreto, 285	São Paulo	São Paulo	Bela Vista	(11) 3016-7700	esportivo.14bis@sescsp.org.br
	Sesc Casa verde	Av. Casa Verde, 327 	São Paulo	São Paulo	Jardim Sao Bento	(11) 2238-3300	programacao.casaverde@sescsp.org.br
	SESC Santo Amaro	Rua Amador Bueno, 505	São Paulo	São Paulo	Santo Amaro	(11) 5541-4000	prog.tecnicos.santoamaro@sescsp.org.br
	Sesc Santana	Avenida Luiz Dumont Villares, 579	São Paulo	São Paulo	Santana	(11) 2971-8700	jan.balanco@sescsp.org.br
	Sesc Pompeia	Rua Clélia, 93	São Paulo	São Paulo	Água Branca	(11) 3871-7700	socioeducativo.pompeia@sescsp.org.br;oficinas.pompeia@sescsp.org.br; jan.balanco@sescsp.org.br
	Sesc Memórias	Rua Dr. Plínio Barreto, 285 - 3º Andar	São Paulo	São Paulo	Bela Vista	(11) 3016-1655	
	Sesc Bom Retiro	Alameda Nothmann, 185	São Paulo	São Paulo	Campos Elíseos	(11) 3332-3600	paulo.cavalcante@sescsp.org.br
	Sesc Itaquera	Avenida Fernando do Espírito Santo Alves de Mattos, 1000	São Paulo	São Paulo	Itaquera	(11) 2523-9200	leonardo.pereira@sescsp.org.br
	Sesc Ipiranga	Rua Bom Pastor, 822	São Paulo	São Paulo	Ipiranga	(11) 3340-2000	guilherme.land@sescsp.org.br
	Sesc Interlagos	Avenida Manuel Alves Soares, 1100	São Paulo	São Paulo	Parque Colonial	(11) 5662-9500	tec.prog.interlagos@sescsp.org.br
	Sesc Carmo	Rua do Carmo, 147	São Paulo	São Paulo	Sé	(11) 3111-7000	programacao.carmo@sescsp.org.br
	Sesc Campo Limpo	Rua Nossa Sra. do Bom Conselho, 120	São Paulo	São Paulo	Vila Prel	(11) 5510-2700	programação.campolimpo@sescsp.org.br
	Sesc Avenida Paulista	Avenida Paulista, 119	São Paulo	São Paulo	Bela Vista	(11) 3170-0800	socioeducativo.avenidapaulista@sescsp.org.br ;infantojuvenil.avenidapaulista@sescsp.org.br; cenicas.avenidapaulista@sescsp.org.br ;musica.avenidapaulista@sescsp.org.br ; literatura.avenidapaulista@sescsp.org.br ; fisicoesportivo.avenidapaulista@sescsp.org.br ; artesvisuais.avenidapaulista@sescsp.org.br ; 
	Sesc 24 de Maio	Rua 24 de Maio, 109	São Paulo	São Paulo	República	(11) 3350-6300	educativo.24demaio@sescsp.org.br
	Sesc Pinheiros	Rua Pais Leme, 195	São Paulo	São Paulo	Pinheiros	(11) 3095-9400	jailton.carvalho@sescsp.org.br
	Sesc Florêncio de Abreu	Rua Florêncio de Abreu, 305	São Paulo	São Paulo	Centro Histórico	(11) 3329-2800	socioeducativo.florenciodeabreu@sescsp.org.br
	Sesc Consolação	Rua Dr. Vila Nova, 245	São Paulo	São Paulo	Vila Buarque	(11) 3234-3000	abigail.vaz@sescsp.org.br
	Sesc Belenzinho	Rua Padre Adelino, 1000	São Paulo	São Paulo	Belenzinho	(11) 2076-9700	nuse.belenzinho@sescsp.org.br;nip.belenzinho@sescsp.org.br
	Administração Regional do Sesc São Paulo	Avenida Álvaro Ramos, 991	São Paulo	São Paulo	Belenzinho	(11) 2607-8000	
	Programadores da área de artes visuais	Todos os programadores tem acesso					cursoseoficinas.tecnologiaseartes@sescsp.org.br
							
							
Grande São Paulo e Litoral							
	Nome	Endereço	Estado	Cidade	Bairro	Telefone	E-mail
	Sesc São Caetano	R. Piauí, 554	São Paulo	São Caetano do Su	Santa Paula	(11) 4223-8800	sescsp.org.br/saocaetano
	Sesc Santo André	Rua Tamarutaca, 302	São Paulo	Santo André	Vila Guiomar	(11) 4469-1200	nucleosocioeducativo.santoandre@sescsp.org.br
	Sesc Osasco	Tv. Gilmar de Franca Crispim, 9	São Paulo	Osasco	Jardim das Flore	(11) 3184-0900	contatoprogramacao.osasco@sescsp.org.br
	Sesc Mogi das Cruzes	Rua Rogerio Tacola, 118	São Paulo	Mogi das Cruzes	Socorro	(11) 4728-6200	programacao.mogi@sescsp.org.br
	Sesc Jundiaí	Av. Antônio Frederico Ozanan, 6600	São Paulo	Jundiaí	Jardim Botânico	(11) 4583-4900	projetos.jundiai@sescsp.org.br
	Sesc Guarulhos	R. Guilherme Lino dos Santos, 1200	São Paulo	Guarulhos	Jardim Flor do Campo	(11) 2475-5550	
	Sesc Bertioga	R. Pastor Djalma da Silva Coimbra, 20 	São Paulo	Bertioga	Jardim Rio da Praia	(13) 3319-7700	sescsp.org.br/bertioga
	Sesc - Santos	R. Conselheiro Ribas, 136	São Paulo	Santos	Aparecida	(13) 3278-9800	tecnicosprogramacao.santos@sescsp.org.br
							
							
	Interior						
	Nome	Endereço	Estado	Cidade	Bairro	Telefone	E-mail
	Sesc Sorocaba	Rua Barão de Tatuí, 549	São Paulo	Sorocaba	Jardim Faculdade	(15) 3332-9933	programacao.sorocaba@sescsp.org.br
	Sesc São Jose dos Campos	Av. Dr. Ademar de Barros, 999 	São Paulo	São Jose dos Campos	Jardim Sao Dimas	(12) 3904-2000	programacao.sjcampos@sescsp.org.br
	Sesc Rio Preto	Av. Francisco das C. Oliveira, 1333	São Paulo	São Jose do Rio Preto	Chacara Mun.	(17) 3216-9300	marcos.takeda@sescsp.org.br
	Sesc Registro	Avenida Prefeito Jonas Banks Leite 57	São Paulo	Registro	Centro	(13) 3828-4950	allan.kendy@sescsp.org.br
	Sesc Presidente prudente / Thermas	Rua Alberto Peters, 111	São Paulo	Pres. Prudente	Jardim das Rosas	(18) 3226-0400	daniel.yonashiro@sescsp.org.br
	Sesc Piracicaba	R. Ipiranga, 155	São Paulo	Piracicaba	Centro	(19) 3437-9292	lua.trento@sescsp.org.br
	Sesc Campinas	Rua Dom Jose I, 2033	São Paulo	Campinas	Bonfim	(19) 3737-1500	lerisson.nascimento@sescsp.org.br
	Sesc Birigui	R. Manoel Domingos Ventura, 121	São Paulo	Birigui	Vila Xavier	(18) 3649-4730	beatriz.snunes@sescsp.org.br
	Sesc Bauru	Av. Aureliano Cardia, 6-71	São Paulo	Bauru	Vila Cardia	(14) 3235-1750	diversidades.bauru@sescsp.org.br
	Sesc Catanduva	Praça Felício Tonello, 228	São Paulo	Catanduva	Vila Rodrigues	(17) 3524-9200	alexandre.ramos@sescsp.org.br
	Sesc Ribeirão Preto	R. Tibiriçá, 50 	São Paulo	Ribeirão Preto	Centro	(16) 3977-4477	livia.santos@sescsp.org.br
`;

async function run() {
  const lines = rawData.trim().split('\n');
  const leads = [];
  let currentSubcategory = 'Capital';

  for (let line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed === '') continue;
    
    if (trimmed.includes('São Paulo Capital')) { currentSubcategory = 'Capital'; continue; }
    if (trimmed.includes('Grande São Paulo')) { currentSubcategory = 'Grande SP e Litoral'; continue; }
    if (trimmed.includes('Interior')) { currentSubcategory = 'Interior'; continue; }
    if (trimmed.startsWith('Nome')) continue;

    // Tentar separar por tabs primeiro, se não por múltiplos espaços
    let parts = line.split('\t').map(p => p.trim());
    if (parts.length < 5) {
        parts = line.split(/\s{2,}/).map(p => p.trim());
    }

    if (parts.length < 2) continue;

    const nome = parts[0];
    const emailsRaw = parts[parts.length - 1];
    
    if (!emailsRaw || !emailsRaw.includes('@')) continue;

    const emailList = emailsRaw.split(/[;,\s]+/).filter(e => e.includes('@'));

    for (let email of emailList) {
      leads.push({
        institution_name: nome,
        email: email.toLowerCase(),
        phone: parts.find(p => /\(\d{2}\)\s\d{4,5}-\d{4}/.test(p)) || '',
        city: parts.includes('São Paulo') ? 'São Paulo' : currentSubcategory,
        state: 'São Paulo',
        category: 'SESC',
        subcategory: currentSubcategory,
        status: 'Novo'
      });
    }
  }

  console.log(`Organizados ${leads.length} leads para inserção.`);

  if (leads.length === 0) return;

  const { data, error } = await supabase
    .from('leads')
    .insert(leads);

  if (error) {
    console.error('Erro na inserção:', error);
  } else {
    console.log('Sucesso! Todos os leads foram inseridos.');
  }
}

run();
