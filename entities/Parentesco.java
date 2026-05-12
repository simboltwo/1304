package com.naapi.api.entities;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "tb_parentescos")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Parentesco {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String descricao;
}