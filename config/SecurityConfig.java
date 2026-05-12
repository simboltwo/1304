package com.naapi.api.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Autowired
    SecurityFilter securityFilter;

    @Value("${app.cors.allowed-origins:http://localhost:4200,http://localhost:8080}")
    private String allowedOriginsProp;

    private static final String NAAPI = "CARGO_COORDENADOR_NAAPI";
    private static final String TECNICO = "CARGO_TECNICO";
    private static final String ESTAGIARIO = "CARGO_ESTAGIARIO";
    private static final String COORD_CURSO = "CARGO_COORDENADOR_CURSO";
    private static final String PROFESSOR = "CARGO_PROFESSOR";

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(authorize -> authorize

                    
                    .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                    .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                    .requestMatchers("/auth/**", "/api/auth/**").permitAll()
                    .requestMatchers(HttpMethod.GET, "/uploads/**").permitAll()

                    
                    .requestMatchers("/usuarios/me").authenticated()
                    .requestMatchers(HttpMethod.GET, "/usuarios/**").hasAnyAuthority(NAAPI, TECNICO, ESTAGIARIO, COORD_CURSO, PROFESSOR)
                    
                    
                    .requestMatchers(HttpMethod.PUT, "/usuarios/**").authenticated()
                    
                    
                    .requestMatchers("/usuarios/**").hasAuthority(NAAPI)

                    
                    .requestMatchers("/dashboard/**").hasAnyAuthority(NAAPI, TECNICO, ESTAGIARIO, COORD_CURSO, PROFESSOR)

                    
                    .requestMatchers(HttpMethod.GET, "/atendimentos/**").hasAnyAuthority(NAAPI, TECNICO, ESTAGIARIO, COORD_CURSO, PROFESSOR)
                    .requestMatchers("/atendimentos/**").hasAnyAuthority(NAAPI, TECNICO, ESTAGIARIO, COORD_CURSO)

                    
                    
                    .requestMatchers(HttpMethod.GET, "/alunos/**", "/turmas/**", "/disciplinas/**", "/cursos/**").authenticated()
                    
                    
                    .requestMatchers(HttpMethod.POST, "/alunos/**", "/turmas/**", "/disciplinas/**", "/cursos/**").hasAnyAuthority(NAAPI, TECNICO, ESTAGIARIO, COORD_CURSO)
                    .requestMatchers(HttpMethod.PUT, "/alunos/**", "/turmas/**", "/disciplinas/**", "/cursos/**").hasAnyAuthority(NAAPI, TECNICO, ESTAGIARIO, COORD_CURSO)
                    
                    .requestMatchers(HttpMethod.DELETE, "/alunos/**", "/turmas/**", "/disciplinas/**", "/cursos/**").hasAnyAuthority(NAAPI, TECNICO)

                    
                    .requestMatchers(HttpMethod.GET, "/peis/**", "/laudos/**").authenticated()
                    .requestMatchers(HttpMethod.POST, "/peis/**", "/laudos/**").hasAnyAuthority(NAAPI, TECNICO, ESTAGIARIO, COORD_CURSO)
                    .requestMatchers(HttpMethod.PUT, "/peis/**", "/laudos/**").hasAnyAuthority(NAAPI, TECNICO, ESTAGIARIO, COORD_CURSO)
                    .requestMatchers(HttpMethod.DELETE, "/peis/**", "/laudos/**").hasAnyAuthority(NAAPI, TECNICO)

                    
                    .requestMatchers(HttpMethod.GET, "/diagnosticos/**", "/tipos-atendimento/**", "/parentescos/**").authenticated()
                    .requestMatchers("/diagnosticos/**", "/tipos-atendimento/**", "/parentescos/**").hasAnyAuthority(NAAPI, TECNICO, ESTAGIARIO)

                    
                    .requestMatchers(HttpMethod.DELETE, "/**").hasAuthority(NAAPI)
                    .anyRequest().authenticated()
                )
                .addFilterBefore(securityFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }
    
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        List<String> allowedOrigins = Arrays.stream(allowedOriginsProp.split(","))
            .map(String::trim)
            .filter(origin -> !origin.isEmpty())
            .toList();
        configuration.setAllowedOrigins(allowedOrigins);
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS", "HEAD", "PATCH"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
    
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration authenticationConfiguration) throws Exception {
        return authenticationConfiguration.getAuthenticationManager();
    }
    
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
