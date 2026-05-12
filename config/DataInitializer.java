package com.naapi.api.config;

import com.naapi.api.entities.Cargo;
import com.naapi.api.entities.Usuario;
import com.naapi.api.enums.TipoCargo;
import com.naapi.api.repositories.CargoRepository;
import com.naapi.api.repositories.UsuarioRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;

@Configuration
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true", matchIfMissing = true)
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private CargoRepository cargoRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Value("${app.seed.admin.email:}")
    private String seedAdminEmail;

    @Value("${app.seed.admin.nome:Coordenador NAAPI}")
    private String seedAdminNome;

    @Value("${app.seed.admin.senha:}")
    private String seedAdminSenha;

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        System.out.println(">>> INICIANDO DATA INITIALIZER <<<");

        if (seedAdminEmail == null || seedAdminEmail.isBlank() || seedAdminSenha == null || seedAdminSenha.isBlank()) {
            throw new RuntimeException("SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD sao obrigatorios quando app.seed.enabled=true");
        }

        String cargoName = TipoCargo.CARGO_COORDENADOR_NAAPI.name();
        String[] cargosFixos = new String[] {
            TipoCargo.CARGO_COORDENADOR_NAAPI.name(),
            TipoCargo.CARGO_COORDENADOR_CURSO.name(),
            TipoCargo.CARGO_ESTAGIARIO.name(),
            TipoCargo.CARGO_TECNICO.name(),
            TipoCargo.CARGO_PROFESSOR.name()
        };

        for (String cargoFixo : cargosFixos) {
            if (cargoRepository.findByAutoridade(cargoFixo) == null) {
                Cargo c = new Cargo();
                c.setAutoridade(cargoFixo);
                cargoRepository.save(c);
            }
        }

        Cargo cargo = cargoRepository.findByAutoridade(cargoName);
        if (cargo == null) {
            throw new RuntimeException("Cargo base nao encontrado apos seed");
        }

        criarUsuarioSeNaoExistir(
            seedAdminEmail.trim().toLowerCase(),
            seedAdminNome,
            seedAdminSenha,
            TipoCargo.CARGO_COORDENADOR_NAAPI
        );
    }

    private void criarUsuarioSeNaoExistir(String email, String nome, String senha, TipoCargo tipoCargo) {
        if (usuarioRepository.findByEmail(email).isEmpty()) {
            System.out.println(">>> Criando usuario: " + email + " <<<");

            Usuario usuario = new Usuario();
            usuario.setNome(nome);
            usuario.setEmail(email);
            usuario.setSenha(passwordEncoder.encode(senha));
            usuario.setAtivo(true);
            usuario.setMatricula("00000");

            usuario.setCargo(tipoCargo.name());
            usuario.setCargos(new HashSet<>());
            usuario.setTurmas(new HashSet<>());

            usuario = usuarioRepository.save(usuario);

            Cargo cargoEntity = cargoRepository.findByAutoridade(tipoCargo.name());

            vincularUsuarioCargo(usuario.getId(), cargoEntity.getId());

            System.out.println(">>> Usuario " + email + " criado com sucesso! <<<");
        } else {
            System.out.println(">>> Usuario " + email + " ja existe. Pulando. <<<");
        }
    }

    private void vincularUsuarioCargo(Long usuarioId, Long cargoId) {
        try {
            String sqlCheck = "SELECT count(*) FROM tb_usuarios_cargos WHERE usuario_id = :uid AND cargo_id = :cid";
            Number count = (Number) entityManager.createNativeQuery(sqlCheck)
                    .setParameter("uid", usuarioId)
                    .setParameter("cid", cargoId)
                    .getSingleResult();

            if (count.longValue() == 0) {
                String sqlInsert = "INSERT INTO tb_usuarios_cargos (usuario_id, cargo_id) VALUES (:uid, :cid)";
                entityManager.createNativeQuery(sqlInsert)
                        .setParameter("uid", usuarioId)
                        .setParameter("cid", cargoId)
                        .executeUpdate();
            }
        } catch (Exception e) {
            System.err.println("Erro ao vincular cargo: " + e.getMessage());
        }
    }
}