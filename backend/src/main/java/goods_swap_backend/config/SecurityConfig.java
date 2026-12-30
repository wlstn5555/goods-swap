
package goods_swap_backend.config;

import goods_swap_backend.security.JwtAuthenticationFilter;
import goods_swap_backend.service.JwtService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.ArrayList;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Value("${app.cors.allowed-origins:http://localhost:5173}")
    private String allowedOrigins;

    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter(
            JwtService jwtService) {
        return new JwtAuthenticationFilter(jwtService);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationFilter jwtAuthenticationFilter)
            throws Exception {

        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.disable())
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth

                        // CORS 사전 요청 허용
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // 회원가입·로그인·아이디/닉네임 중복 확인
                        .requestMatchers(
                                "/api/users/signup",
                                "/api/users/login",
                                "/api/users/check-username",
                                "/api/users/check-nickname")
                        .permitAll()

                        // 게시글 조회는 비로그인 허용
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/posts",
                                "/api/posts/**")
                        .permitAll()

                        // 게시글별 교환 신청 개수 조회는 비로그인 허용
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/applications/post/*/count")
                        .permitAll()

                        // 게시글별 찜 개수 조회는 비로그인 허용
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/jjims/post/*/count")
                        .permitAll()

                        // 교환터(유저 공개 프로필) 및 사용자 후기 조회는 비로그인 허용
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/shops/**",
                                "/api/reviews/user/**")
                        .permitAll()

                        // 1:1 문의 접수는 비로그인 허용 (토큰이 있으면 컨트롤러에서 userId를 함께 저장)
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/inquiries")
                        .permitAll()

                        // 관리자 API(/api/admin/**)를 포함한 나머지 API는 로그인 필수
                        // (관리자 여부는 AdminService.verifyAdmin에서 403으로 검증)
                        .anyRequest().authenticated())
                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(parseAllowedOrigins());

        configuration.setAllowedMethods(
                List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));

        configuration.setAllowedHeaders(
                List.of("Authorization", "Content-Type"));

        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }

    // ALLOWED_ORIGINS 환경변수의 콤마 구분 origin 목록을 파싱한다.
    private List<String> parseAllowedOrigins() {

        List<String> origins = new ArrayList<>();

        if (allowedOrigins != null) {
            for (String origin : allowedOrigins.split(",")) {
                String trimmed = origin.trim().replaceAll("/+$", "");

                if (!trimmed.isEmpty()) {
                    origins.add(trimmed);
                }
            }
        }

        if (origins.isEmpty()) {
            origins.add("http://localhost:5173");
        }

        return origins;
    }
}
