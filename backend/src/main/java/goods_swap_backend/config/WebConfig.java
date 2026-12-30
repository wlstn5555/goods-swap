
package goods_swap_backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.ArrayList;
import java.util.List;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${app.cors.allowed-origins:http://localhost:5173}")
    private String allowedOrigins;

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(parseAllowedOrigins())
                .allowedMethods(
                        "GET",
                        "POST",
                        "PUT",
                        "DELETE",
                        "OPTIONS")
                .allowedHeaders(
                        "Authorization",
                        "Content-Type")
                .maxAge(3600);
    }

    // ALLOWED_ORIGINS 환경변수의 콤마 구분 origin 목록을 파싱한다.
    private String[] parseAllowedOrigins() {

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

        return origins.toArray(new String[0]);
    }
}
