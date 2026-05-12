package com.naapi.api.services;

import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.naapi.api.dtos.AlunoDTO;
import com.naapi.api.dtos.DiagnosticoDTO;
import com.naapi.api.dtos.ResponsavelDTO;
import com.naapi.api.entities.Pei;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.time.format.DateTimeFormatter;
import java.util.Date;
import java.util.List;

@Service
public class RelatorioPdfService {

    
    private static final Color COR_AZUL_CEFET = new Color(0, 51, 102); 
    private static final Color COR_CINZA_CABECALHO_TABELA = new Color(230, 230, 230);
    
    
    private static final Font FONTE_TITULO_DOC = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, COR_AZUL_CEFET);
    private static final Font FONTE_SUBTITULO_SECAO = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.BLACK);
    private static final Font FONTE_LABEL = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.DARK_GRAY);
    private static final Font FONTE_VALOR = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.BLACK);
    private static final Font FONTE_RODAPE = FontFactory.getFont(FontFactory.HELVETICA, 8, Color.GRAY);

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    public void exportar(HttpServletResponse response, List<AlunoDTO> listaAlunos) throws IOException {
        Document document = new Document(PageSize.A4, 30, 30, 40, 40);
        PdfWriter writer = PdfWriter.getInstance(document, response.getOutputStream());
        
        adicionarRodape(writer);

        document.open();

        for (AlunoDTO aluno : listaAlunos) {
            adicionarCabecalhoInstitucional(document, "FICHA DE ACOMPANHAMENTO - NAAPI");
            document.add(Chunk.NEWLINE);

            adicionarSecaoDadosPessoais(document, aluno);
            adicionarSecaoFamilia(document, aluno);
            adicionarSecaoAcademica(document, aluno);
            adicionarSecaoNaapi(document, aluno);
            adicionarSecaoDiagnosticos(document, aluno);

            
            if (listaAlunos.indexOf(aluno) < listaAlunos.size() - 1) {
                document.newPage();
            }
        }
        document.close();
    }

    public void exportarPei(HttpServletResponse response, Pei pei) throws IOException {
        Document document = new Document(PageSize.A4, 30, 30, 40, 40);
        PdfWriter writer = PdfWriter.getInstance(document, response.getOutputStream());
        
        adicionarRodape(writer);

        document.open();

        adicionarCabecalhoInstitucional(document, "PLANO EDUCACIONAL INDIVIDUALIZADO (PEI)");
        document.add(Chunk.NEWLINE);

        
        criarTituloSecao(document, "Dados de Identificação");
        PdfPTable t = criarTabela(2);
        
        String nomeAluno = (pei.getAluno() != null) ? pei.getAluno().getNome() : "NÃO VINCULADO";
        String matricula = (pei.getAluno() != null) ? pei.getAluno().getMatricula() : "-";
        String curso = (pei.getAluno() != null && pei.getAluno().getCurso() != null) ? pei.getAluno().getCurso().getNome() : "-";

        t.addCell(criarCelula("Nome do Discente:", nomeAluno));
        t.addCell(criarCelula("Matrícula:", matricula));
        
        PdfPCell cCurso = criarCelula("Curso:", curso);
        cCurso.setColspan(2);
        t.addCell(cCurso);

        t.addCell(criarCelula("Data de Elaboração:", pei.getDataElaboracao() != null ? pei.getDataElaboracao().format(DATE_FMT) : "Não informada"));
        t.addCell(criarCelula("Status do PEI:", pei.getStatus() != null ? pei.getStatus().toString() : "Rascunho"));
        
        document.add(t);
        document.add(Chunk.NEWLINE);

        
        adicionarConteudoPei(document, "1. Habilidades e Potencialidades", pei.getHabilidades());
        adicionarConteudoPei(document, "2. Dificuldades e Necessidades Educacionais", pei.getDificuldades());
        adicionarConteudoPei(document, "3. Objetivos de Curto Prazo", pei.getObjetivosCurtoPrazo());
        adicionarConteudoPei(document, "4. Objetivos de Longo Prazo", pei.getObjetivosLongoPrazo());
        adicionarConteudoPei(document, "5. Metodologias e Estratégias de Ensino", pei.getMetodologias());
        adicionarConteudoPei(document, "6. Recursos Didáticos e Acessibilidade", pei.getRecursos());
        adicionarConteudoPei(document, "7. Processo Avaliativo", pei.getAvaliacao());

        

        document.close();
    }

    

    private void adicionarRodape(PdfWriter writer) {
        HeaderFooter footer = new HeaderFooter(new Phrase("Página ", FONTE_RODAPE), true);
        footer.setAlignment(Element.ALIGN_CENTER);
        footer.setBorder(Rectangle.NO_BORDER);
        documentSetFooter(writer, footer);
    }
    
    
    private void documentSetFooter(PdfWriter writer, HeaderFooter footer) {
        
        
        
        
        
        
        
    }

    private void adicionarCabecalhoInstitucional(Document doc, String tituloRelatorio) {
        PdfPTable headerTable = new PdfPTable(new float[]{18f, 64f, 18f});
        headerTable.setWidthPercentage(100);

        PdfPCell leftLogoCell = new PdfPCell();
        leftLogoCell.setBorder(Rectangle.NO_BORDER);
        leftLogoCell.setVerticalAlignment(Element.ALIGN_MIDDLE);
        leftLogoCell.setHorizontalAlignment(Element.ALIGN_CENTER);
        Image cefetLogo = loadLogoFromClasspath("/static/assets/CEFET-MG_simplificada-positivo.webp", 78f);
        if (cefetLogo != null) {
            leftLogoCell.addElement(cefetLogo);
        }
        headerTable.addCell(leftLogoCell);

        PdfPCell centerCell = new PdfPCell();
        centerCell.setBorder(Rectangle.NO_BORDER);
        centerCell.setPaddingBottom(6f);
        centerCell.setVerticalAlignment(Element.ALIGN_MIDDLE);

        Paragraph p1 = new Paragraph(tituloRelatorio, FONTE_TITULO_DOC);
        Paragraph p2 = new Paragraph("CEFET-MG - Campus Timóteo | NAAPI Timóteo", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9.5f, new Color(68, 68, 68)));
        Paragraph p3 = new Paragraph("Gerado em: " + new java.text.SimpleDateFormat("dd/MM/yyyy 'às' HH:mm").format(new Date()), FONTE_RODAPE);

        p1.setAlignment(Element.ALIGN_CENTER);
        p2.setAlignment(Element.ALIGN_CENTER);
        p3.setAlignment(Element.ALIGN_CENTER);
        p2.setSpacingBefore(2f);
        p3.setSpacingBefore(2f);

        centerCell.addElement(p1);
        centerCell.addElement(p2);
        centerCell.addElement(p3);
        headerTable.addCell(centerCell);

        PdfPCell rightLogoCell = new PdfPCell();
        rightLogoCell.setBorder(Rectangle.NO_BORDER);
        rightLogoCell.setVerticalAlignment(Element.ALIGN_MIDDLE);
        rightLogoCell.setHorizontalAlignment(Element.ALIGN_CENTER);
        Image naapiLogo = loadLogoFromClasspath("/static/assets/NAAPI-TM_positivo.png", 66f);
        if (naapiLogo != null) {
            rightLogoCell.addElement(naapiLogo);
        }
        headerTable.addCell(rightLogoCell);

        doc.add(headerTable);
        doc.add(Chunk.NEWLINE);
    }

    private Image loadLogoFromClasspath(String path, float maxWidth) {
        try (InputStream inputStream = getClass().getResourceAsStream(path)) {
            if (inputStream == null) return null;
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            inputStream.transferTo(baos);
            Image image = Image.getInstance(baos.toByteArray());
            image.scaleToFit(maxWidth, 42f);
            image.setAlignment(Image.ALIGN_CENTER);
            return image;
        } catch (Exception ex) {
            return null;
        }
    }

    private void criarTituloSecao(Document doc, String titulo) {
        PdfPTable table = new PdfPTable(1);
        table.setWidthPercentage(100);
        table.setSpacingBefore(10);
        table.setSpacingAfter(7);
        
        PdfPCell cell = new PdfPCell(new Phrase(titulo, FONTE_SUBTITULO_SECAO));
        cell.setBackgroundColor(new Color(241, 241, 241));
        cell.setVerticalAlignment(Element.ALIGN_MIDDLE);
        cell.setPaddingTop(5f);
        cell.setPaddingBottom(6f);
        cell.setPaddingLeft(8f);
        cell.setBorder(Rectangle.BOX);
        cell.setBorderColor(new Color(225, 225, 225));
        
        table.addCell(cell);
        doc.add(table);
    }

    

    private void adicionarSecaoDadosPessoais(Document doc, AlunoDTO aluno) {
        criarTituloSecao(doc, "Dados Pessoais");
        PdfPTable t = criarTabela(2);
        
        t.addCell(criarCelula("Nome Completo:", aluno.getNome()));
        t.addCell(criarCelula("Matrícula:", aluno.getMatricula()));
        t.addCell(criarCelula("CPF:", aluno.getCpf()));
        t.addCell(criarCelula("Data de Nascimento:", aluno.getDataNascimento() != null ? aluno.getDataNascimento().format(DATE_FMT) : "-"));
        t.addCell(criarCelula("E-mail:", aluno.getEmail()));
        t.addCell(criarCelula("Telefone/Celular:", aluno.getTelefone()));
        
        doc.add(t);
    }

    private void adicionarSecaoFamilia(Document doc, AlunoDTO aluno) {
        criarTituloSecao(doc, "Família e Responsáveis");
        
        boolean autorizado = Boolean.TRUE.equals(aluno.getPaisAutorizadosBuscar());
        Paragraph pAuth = new Paragraph();
        pAuth.add(new Chunk("Pais/Responsáveis autorizados a receber informações? ", FONTE_LABEL));
        pAuth.add(new Chunk(autorizado ? "SIM" : "NÃO", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, autorizado ? new Color(0, 100, 0) : Color.RED)));
        doc.add(pAuth);
        doc.add(Chunk.NEWLINE);

        if (aluno.getListaResponsaveis() != null && !aluno.getListaResponsaveis().isEmpty()) {
            PdfPTable t = criarTabela(3);
            setTableWidthsSafely(t, 36f, 22f, 42f);
            t.addCell(criarCelulaHeaderTabela("NOME"));
            t.addCell(criarCelulaHeaderTabela("PARENTESCO"));
            t.addCell(criarCelulaHeaderTabela("CONTATO"));
            
            for (ResponsavelDTO resp : aluno.getListaResponsaveis()) {
                t.addCell(criarCelulaTabela(resp.nome()));
                t.addCell(criarCelulaTabela(resp.parentesco()));
                
                String contato = "";
                if (resp.telefone() != null) contato += resp.telefone();
                if (resp.email() != null) contato += "\n" + resp.email();
                t.addCell(criarCelulaTabela(contato));
            }
            doc.add(t);
        } else {
            doc.add(new Paragraph("Nenhum responsável cadastrado.", FONTE_VALOR));
        }
    }

    private void adicionarSecaoAcademica(Document doc, AlunoDTO aluno) {
        criarTituloSecao(doc, "Dados Acadêmicos");
        PdfPTable t = criarTabela(2);

        boolean tecnico = "TECNICO".equalsIgnoreCase(aluno.getTipoAluno());
        String tipoAluno = tecnico ? "ENSINO TÉCNICO" : "GRADUAÇÃO";
        
        PdfPCell cCurso = criarCelula("Curso:", aluno.getNomeCurso());
        cCurso.setColspan(2);
        t.addCell(cCurso);
        
        t.addCell(criarCelula("Status SIGAA:", aluno.getStatus() != null ? aluno.getStatus().toString() : "-"));
        t.addCell(criarCelula("Tipo de Aluno:", tipoAluno));
        t.addCell(criarCelula("Ano de Ingresso:", aluno.getAnoIngresso() != null ? String.valueOf(aluno.getAnoIngresso()) : "-"));

        if (tecnico) {
            t.addCell(criarCelula("Série Atual:", aluno.getSerieAtual()));
            t.addCell(criarCelula("Turno:", aluno.getTurno()));
        } else {
            t.addCell(criarCelula("Período Atual:", aluno.getPeriodoAtual()));
            t.addCell(criarCelula("Curso Secundário:", aluno.getNomeCursoSecundario()));
        }
        
        
        
        String turmas = (aluno.getTurmas() != null && !aluno.getTurmas().isEmpty()) 
                ? String.join(", ", aluno.getTurmas()) 
                : "Nenhuma turma registrada";
        
        PdfPCell cTurmas = criarCelula("Turmas Matriculadas:", turmas);
        cTurmas.setColspan(2);
        t.addCell(cTurmas);
        
        doc.add(t);
    }

    private void adicionarSecaoNaapi(Document doc, AlunoDTO aluno) {
        criarTituloSecao(doc, "Acompanhamento NAAPI");
        PdfPTable t = criarTabela(2);
        
        t.addCell(criarCelula("Em Acompanhamento?", Boolean.TRUE.equals(aluno.getEmAcompanhamento()) ? "SIM" : "NÃO"));
        t.addCell(criarCelula("Prioridade:", aluno.getPrioridade() != null ? aluno.getPrioridade() : "-"));
        t.addCell(criarCelula("Tipo de Atendimento:", aluno.getNomeTipoAtendimento()));
        t.addCell(criarCelula("Processo SIPAC:", aluno.getProcessoSipac()));
        t.addCell(criarCelula("Membro NAAPI Resp.:", aluno.getNomeMembroNaapi()));
        t.addCell(criarCelula("Assistente Resp.:", aluno.getNomeAssistente()));
        t.addCell(criarCelula("Possui PEI?", Boolean.TRUE.equals(aluno.getPossuiPei()) ? "SIM" : "NÃO"));
        t.addCell(criarCelula("Prova em Outro Espaço?", Boolean.TRUE.equals(aluno.getRealizaProvaOutroEspaco()) ? "SIM" : "NÃO"));
        
        doc.add(t);
        documentAddTextoLongo(doc, "Adaptações Necessárias:", aluno.getAdaptacoesNecessarias());
        documentAddTextoLongo(doc, "Necessidades Específicas:", aluno.getNecessidadesRelatorio());
        documentAddTextoLongo(doc, "Anotações Internas:", aluno.getAnotacoesNaapi());
    }

    private void adicionarSecaoDiagnosticos(Document doc, AlunoDTO aluno) {
        criarTituloSecao(doc, "Saúde e Diagnósticos");
        
        if (aluno.getDataLaudo() != null) {
            Paragraph pData = new Paragraph("Data de Apresentação do Laudo: " + aluno.getDataLaudo().format(DATE_FMT), FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 10));
            pData.setSpacingAfter(5);
            doc.add(pData);
        }

        if (aluno.getDiagnosticos() != null && !aluno.getDiagnosticos().isEmpty()) {
            PdfPTable t = criarTabela(2);
            setTableWidthsSafely(t, 78f, 22f);
            t.addCell(criarCelulaHeaderTabela("DIAGNÓSTICO"));
            t.addCell(criarCelulaHeaderTabela("CID"));
            
            for (DiagnosticoDTO d : aluno.getDiagnosticos()) {
                t.addCell(criarCelulaTabela(d.getNome()));
                t.addCell(criarCelulaTabela(d.getCid()));
            }
            doc.add(t);
        } else {
            doc.add(new Paragraph("Nenhum diagnóstico registrado no sistema.", FONTE_VALOR));
        }
    }

    

    private void adicionarConteudoPei(Document doc, String titulo, String conteudo) {
        criarTituloSecao(doc, titulo);
        
        PdfPTable t = new PdfPTable(1);
        t.setWidthPercentage(100);
        
        String texto = (conteudo != null && !conteudo.trim().isEmpty()) ? conteudo : "Não se aplica / Não informado.";
        
        PdfPCell cell = new PdfPCell(new Phrase(texto, FONTE_VALOR));
        cell.setPadding(8);
        cell.setBorderColor(Color.LIGHT_GRAY);
        t.addCell(cell);
        
        doc.add(t);
    }

    

    private PdfPTable criarTabela(int colunas) {
        PdfPTable t = new PdfPTable(colunas);
        if (colunas == 2) {
            setTableWidthsSafely(t, 50f, 50f);
        }
        t.setWidthPercentage(100);
        t.setSpacingBefore(5);
        t.setSpacingAfter(10);
        t.setSplitLate(false);
        t.setSplitRows(true);
        return t;
    }

    private void setTableWidthsSafely(PdfPTable table, float... widths) {
        try {
            table.setWidths(widths);
        } catch (DocumentException ignored) {
        }
    }

    private PdfPCell criarCelula(String label, String valor) {
        PdfPCell cell = new PdfPCell();
        cell.setBorder(Rectangle.BOTTOM);
        cell.setBorderColor(new Color(220, 220, 220));
        cell.setPadding(6);
        cell.setVerticalAlignment(Element.ALIGN_MIDDLE);
        
        Paragraph p = new Paragraph();
        p.setLeading(0f, 1.22f);
        p.add(new Chunk(label + "\n", FONTE_LABEL));
        p.add(new Chunk((valor != null && !valor.isEmpty()) ? valor : "-", FONTE_VALOR));
        
        cell.addElement(p);
        cell.setNoWrap(false);
        return cell;
    }
    
    private PdfPCell criarCelulaHeaderTabela(String texto) {
        PdfPCell c = new PdfPCell(new Phrase(texto, FONTE_LABEL));
        c.setBackgroundColor(COR_CINZA_CABECALHO_TABELA);
        c.setHorizontalAlignment(Element.ALIGN_CENTER);
        c.setVerticalAlignment(Element.ALIGN_MIDDLE);
        c.setPadding(5);
        c.setBorderColor(Color.GRAY);
        return c;
    }
    
    private PdfPCell criarCelulaTabela(String texto) {
        Paragraph p = new Paragraph(texto != null ? texto : "-", FONTE_VALOR);
        p.setLeading(0f, 1.2f);
        PdfPCell c = new PdfPCell();
        c.addElement(p);
        c.setPadding(6);
        c.setVerticalAlignment(Element.ALIGN_MIDDLE);
        c.setBorderColor(Color.LIGHT_GRAY);
        c.setNoWrap(false);
        return c;
    }

    private void documentAddTextoLongo(Document doc, String titulo, String conteudo) {
        if (conteudo != null && !conteudo.trim().isEmpty()) {
            Paragraph pTitulo = new Paragraph(titulo, FONTE_LABEL);
            pTitulo.setSpacingBefore(5);
            doc.add(pTitulo);
            
            Paragraph pConteudo = new Paragraph(conteudo, FONTE_VALOR);
            pConteudo.setLeading(0f, 1.3f);
            pConteudo.setIndentationLeft(10);
            pConteudo.setSpacingAfter(10);
            doc.add(pConteudo);
        }
    }
}
