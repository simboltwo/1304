package com.naapi.api.enums;

public enum TipoCargo {
    CARGO_COORDENADOR_NAAPI("Coordenador NAAPI"),
    CARGO_COORDENADOR_CURSO("Coordenador de Curso"),
    CARGO_TECNICO("Membro Técnico"),
    CARGO_PROFESSOR("Professor"),
    CARGO_ESTAGIARIO("Estagiário");

    private String descricao;

    TipoCargo(String descricao) {
        this.descricao = descricao;
    }

    public String getDescricao() {
        return descricao;
    }
}