package com.naapi.api.services;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.naapi.api.entities.Aluno;
import com.naapi.api.entities.FichaAcompanhamentoIndividual;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class FichaAcompanhamentoPdfService {

    private static final Color COR_AZUL_CEFET = new Color(0, 51, 102);
    private static final Color COR_CINZA_CABECALHO_TABELA = new Color(230, 230, 230);

    private static final Font TITLE = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, COR_AZUL_CEFET);
    private static final Font LABEL = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.DARK_GRAY);
    private static final Font VALUE = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.BLACK);
    private static final Font SUBTITLE = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.BLACK);
    private static final Font RODAPE = FontFactory.getFont(FontFactory.HELVETICA, 8, Color.GRAY);
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter DATETIME_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final ObjectMapper objectMapper = new ObjectMapper();

    public byte[] gerarPdf(Aluno aluno, FichaAcompanhamentoIndividual ficha) {
        try {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            Document document = new Document(PageSize.A4, 30, 30, 30, 30);
            PdfWriter.getInstance(document, baos);
            document.open();

            adicionarCabecalhoInstitucional(document, "Ficha de Acompanhamento Individual");
            document.add(Chunk.NEWLINE);

            criarTituloSecao(document, "Dados do Discente");
            Paragraph title = new Paragraph("Ficha de Acompanhamento Individual", TITLE);
            title.setAlignment(Element.ALIGN_CENTER);
            title.setSpacingAfter(6f);

            PdfPTable meta = new PdfPTable(2);
            meta.setWidths(new float[]{50f, 50f});
            meta.setWidthPercentage(100);
            meta.setSpacingAfter(10f);
            addMeta(meta, "Nome", aluno.getNome());
            addMeta(meta, "Data de nascimento", aluno.getDataNascimento() != null ? aluno.getDataNascimento().format(DATE_FMT) : "Não informado");
            addMeta(meta, "Telefone", blank(aluno.getTelefone()));
            addMeta(meta, "Email", blank(aluno.getEmail()));
            addMeta(meta, "Endereço", blank(aluno.getEnderecoResidencialCompleto()));
            addMeta(meta, "LGPD", Boolean.TRUE.equals(ficha.getConsentimentoLgpd()) ? "Autorizado" : "Não autorizado");
            addMeta(meta, "Última atualização", formatDateTime(ficha.getUpdatedAt()));
            document.add(meta);

            criarTituloSecao(document, "Questionário e Respostas");
            Map<String, Object> respostas = parseRespostas(ficha.getRespostasJson());
            Map<String, String> labels = labels();

            PdfPTable tabela = new PdfPTable(new float[]{42f, 58f});
            tabela.setWidthPercentage(100);
            for (Map.Entry<String, String> entry : labels.entrySet()) {
                String key = entry.getKey();
                String label = entry.getValue();
                Object raw = respostas.get(key);
                String valor = formatResposta(key, raw);
                addQaRow(tabela, label, valor);
            }

            document.add(tabela);

            Paragraph rodape = new Paragraph("Documento gerado automaticamente pelo NAAPI em "
                    + new java.text.SimpleDateFormat("dd/MM/yyyy 'às' HH:mm").format(new Date()), RODAPE);
            rodape.setSpacingBefore(12f);
            rodape.setAlignment(Element.ALIGN_RIGHT);
            document.add(rodape);

            document.close();
            return baos.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Erro ao gerar PDF da ficha de acompanhamento.", e);
        }
    }

    private void adicionarCabecalhoInstitucional(Document doc, String tituloRelatorio) throws DocumentException {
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

        Paragraph p1 = new Paragraph(tituloRelatorio, TITLE);
        Paragraph p2 = new Paragraph("CEFET-MG - Campus Timóteo | NAAPI Timóteo", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9.5f, new Color(68, 68, 68)));
        Paragraph p3 = new Paragraph("Gerado em: " + new java.text.SimpleDateFormat("dd/MM/yyyy 'às' HH:mm").format(new Date()), RODAPE);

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

    private void criarTituloSecao(Document doc, String titulo) throws DocumentException {
        PdfPTable table = new PdfPTable(1);
        table.setWidthPercentage(100);
        table.setSpacingBefore(8);
        table.setSpacingAfter(7);

        PdfPCell cell = new PdfPCell(new Phrase(titulo, SUBTITLE));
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

    private void addMeta(PdfPTable table, String label, String value) {
        PdfPCell cell = new PdfPCell();
        cell.setPadding(7f);
        cell.setBorderColor(new Color(220, 220, 220));
        Paragraph p = new Paragraph();
        p.setLeading(0f, 1.2f);
        p.add(new Chunk(label + ": ", LABEL));
        p.add(new Chunk(value, VALUE));
        cell.addElement(p);
        cell.setNoWrap(false);
        table.addCell(cell);
    }

    private void addQaRow(PdfPTable table, String pergunta, String resposta) {
        Paragraph pPergunta = new Paragraph(pergunta, LABEL);
        pPergunta.setLeading(0f, 1.2f);
        PdfPCell q = new PdfPCell();
        q.addElement(pPergunta);
        q.setPadding(7f);
        q.setBackgroundColor(COR_CINZA_CABECALHO_TABELA);
        q.setBorderColor(new Color(220, 220, 220));
        q.setNoWrap(false);

        Paragraph pResposta = new Paragraph(resposta, VALUE);
        pResposta.setLeading(0f, 1.24f);
        PdfPCell a = new PdfPCell();
        a.addElement(pResposta);
        a.setPadding(7f);
        a.setBorderColor(new Color(220, 220, 220));
        a.setNoWrap(false);
        int rowIndex = table.size() / 2;
        if (rowIndex % 2 == 1) {
            a.setBackgroundColor(new Color(248, 250, 253));
        }

        table.addCell(q);
        table.addCell(a);
    }

    private Map<String, Object> parseRespostas(String respostasJson) {
        if (respostasJson == null || respostasJson.isBlank()) return new LinkedHashMap<>();
        try {
            return objectMapper.readValue(respostasJson, new TypeReference<>() {});
        } catch (Exception e) {
            return new LinkedHashMap<>();
        }
    }

    private String blank(String value) {
        return (value == null || value.isBlank()) ? "Não informado" : value;
    }

    private String formatDateTime(LocalDateTime value) {
        return value == null ? "-" : value.format(DATETIME_FMT);
    }

    private String formatResposta(String key, Object raw) {
        if (raw == null) {
            return "Não informado";
        }

        if (raw instanceof Iterable<?>) {
            StringBuilder sb = new StringBuilder();
            int idx = 1;
            for (Object item : (Iterable<?>) raw) {
                if (sb.length() > 0) sb.append("\n");
                String prefix = "opcoesCursoProcesso".equals(key) ? (idx + "ª opção: ") : "• ";
                sb.append(prefix).append(String.valueOf(item));
                idx++;
            }
            return sb.length() == 0 ? "Não informado" : sb.toString();
        }

        return String.valueOf(raw);
    }

    private Map<String, String> labels() {
        Map<String, String> map = new LinkedHashMap<>();
        map.put("cursoIngresso", "Curso que está ingressando");
        map.put("reconhecimentoCefet", "O CEFET-MG é uma instituição reconhecida (0 a 5)");
        map.put("campusInteresse", "O Campus Timóteo do CEFET-MG oferece cursos de meu interesse (0 a 5)");
        map.put("localizacaoDeterminante", "A localização do campus foi determinante para a minha escolha (0 a 5)");
        map.put("familiaInfluenciaEscolha", "Minha família decidiu/influenciou na minha escolha (0 a 5)");
        map.put("preparaEnem", "O CEFET-MG prepara os alunos para o ENEM (0 a 5)");
        map.put("reservaVagas", "O CEFET-MG permite usufruir da política de reserva de vagas no ensino superior futuramente (0 a 5)");
        map.put("opcoesCursoProcesso", "Opções de curso no processo seletivo");
        map.put("profissaoPaisInfluencia", "A profissão dos meus pais influenciou na escolha do curso (0 a 5)");
        map.put("amigosFamiliaInfluencia", "Meus familiares e/ou amigos influenciaram na minha escolha (0 a 5)");
        map.put("interesseConteudos", "Tenho muito interesse pelos conteúdos estudados no curso (0 a 5)");
        map.put("preparoAreasProfissionais", "Os conhecimentos adquiridos no curso me preparam para diversas áreas profissionais (0 a 5)");
        map.put("redeUltimaEscolaFundamental", "A escola do último ano do ensino fundamental era da rede");
        map.put("cidadeEstadoUltimoAnoFundamental", "Cidade/estado em que cursou o último ano do ensino fundamental");
        map.put("atividadeFisica", "Pratica alguma atividade física? Qual(is)?");
        map.put("doencaCronica", "Tem alguma doença crônica?");
        map.put("detalheDoencaCronica", "Se sim, descreva o caso");
        map.put("jaFezAtendimentoPsicologico", "Já fez atendimento psicológico?");
        map.put("atendimentoPsicologicoAtual", "Está em atendimento psicológico?");
        map.put("tempoAtendimentoPsicologico", "Se sim, há quanto tempo está em atendimento psicológico?");
        map.put("atendimentoPsiquiatricoAtual", "Está em atendimento psiquiátrico?");
        map.put("tempoAtendimentoPsiquiatrico", "Se sim, há quanto tempo está em atendimento psiquiátrico?");
        map.put("possuiLaudoMedico", "Possui relatório, declaração ou laudo médico?");
        map.put("condicoesLaudo", "Condição informada em laudo");
        map.put("descricaoCasoLaudo", "Descrição do caso");
        map.put("medicamentoContinuoSaudeMental", "Uso de medicação contínua para saúde mental");
        map.put("atendimentoEducacionalEspecializado", "Já recebeu atendimento educacional especializado?");
        map.put("familiarNoCampus", "Tem familiares que estudam no CEFET-MG Campus Timóteo?");
        map.put("quemFamiliarCurso", "Se sim, quem é o(a) estudante e o curso?");
        map.put("atentoAulas", "Sou um estudante atento às aulas (0 a 5)");
        map.put("comprometimentoTarefas", "Tenho comprometimento com a realização das tarefas escolares (0 a 5)");
        map.put("tempoSalaSuficiente", "O tempo em sala é suficiente para aprender todo o conteúdo (0 a 5)");
        map.put("cidadeMoradiaDuranteCurso", "Cidade de moradia durante os estudos no CEFET-MG");
        map.put("acessoInternetPrincipal", "Principal acesso à internet em casa");
        map.put("equipamentoInternet", "Equipamentos para acesso à internet em casa (exceto celular)");
        map.put("dificuldadesEscolaOrigem", "Principais dificuldades enfrentadas na escola de origem");
        map.put("expectativasDesafios", "Expectativas e possíveis desafios");
        map.put("estudaOutraEscolaOutroTurno", "Estuda em outra escola em outro turno?");
        map.put("tipoEscolaOutroTurno", "Se sim, em que tipo de escola estuda?");
        map.put("atividadeRemunerada", "Exerce atividade remunerada?");
        map.put("horarioTrabalho", "Se sim, qual o horário de trabalho?");
        map.put("cursouPrimeiraSerieAntes", "Cursou a 1ª série do ensino médio anteriormente?");
        map.put("escolaOrigemPrimeiraSerie", "Escola de origem (1ª série) ensino médio");
        map.put("composicaoFamiliar", "Composição familiar");
        map.put("responsavel1Nome", "Nome completo do(a) responsável 1");
        map.put("responsavel1Telefone", "Telefone do(a) responsável 1");
        map.put("responsavel2Nome", "Nome completo do(a) responsável 2");
        map.put("responsavel2Telefone", "Telefone do(a) responsável 2");
        map.put("companheiroNome", "Nome completo do(a) esposo(a)/companheiro(a)");
        map.put("companheiroTelefone", "Telefone do(a) esposo(a)/companheiro(a)");
        return map;
    }
}
