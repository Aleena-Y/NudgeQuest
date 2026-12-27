package com.nudgequest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.Cookie;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:nudgequest-test;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.h2.console.enabled=false"
})
class QuestAccountFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void accountsKeepIndependentXpAndCannotRepeatAQuestWithinItsPeriod() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());

        Cookie firstCsrf = csrfCookie();
        String suffix = UUID.randomUUID().toString();
        MockHttpSession firstSession = signUp("First Player", "first-" + suffix + "@example.com", firstCsrf);
        Quest quest = firstDailyCreativeQuest(firstSession);

        MockHttpServletRequestBuilder completion = completeRequest(quest.id(), firstSession, firstCsrf);
        mockMvc.perform(completion)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.xpEarned").value(quest.xp()));
        mockMvc.perform(completeRequest(quest.id(), firstSession, firstCsrf))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("You have already completed this quest for this period."));
        mockMvc.perform(get("/api/profile").session(firstSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.xp").value(quest.xp()))
                .andExpect(jsonPath("$.achievementsCompleted").value(1));

        Cookie secondCsrf = csrfCookie();
        MockHttpSession secondSession = signUp("Second Player", "second-" + suffix + "@example.com", secondCsrf);
        mockMvc.perform(get("/api/profile").session(secondSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.xp").value(0))
                .andExpect(jsonPath("$.achievementsCompleted").value(0));
        mockMvc.perform(completeRequest(quest.id(), secondSession, secondCsrf))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.xpEarned").value(quest.xp()));
        mockMvc.perform(get("/api/profile").session(secondSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.xp").value(quest.xp()));
    }

    private Cookie csrfCookie() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/csrf"))
                .andExpect(status().isOk())
                .andReturn();
        Cookie cookie = result.getResponse().getCookie("XSRF-TOKEN");
        assertNotNull(cookie);
        return cookie;
    }

    private MockHttpSession signUp(String displayName, String email, Cookie csrf) throws Exception {
        String body = objectMapper.writeValueAsString(
                new SignupRequest(displayName, email, "FriendlyQuest2026!"));
        MvcResult result = mockMvc.perform(post("/api/auth/signup")
                        .cookie(csrf)
                        .header("X-XSRF-TOKEN", csrf.getValue())
                        .contentType("application/json")
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    private Quest firstDailyCreativeQuest(MockHttpSession session) throws Exception {
        String body = mockMvc.perform(get("/api/tasks").session(session))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        JsonNode tasks = objectMapper.readTree(body);
        for (JsonNode task : tasks) {
            if ("CREATIVE".equals(task.path("category").asText())
                    && "DAILY".equals(task.path("frequency").asText())
                    && task.path("unlocked").asBoolean()) {
                return new Quest(task.path("id").asLong(), task.path("xp").asInt());
            }
        }
        throw new AssertionError("The seeded quest catalog should include an unlocked daily creative quest.");
    }

    private MockHttpServletRequestBuilder completeRequest(long questId, MockHttpSession session, Cookie csrf) {
        return post("/api/tasks/{taskId}/complete", questId)
                .session(session)
                .cookie(csrf)
                .header("X-XSRF-TOKEN", csrf.getValue());
    }

    private record SignupRequest(String displayName, String email, String password) {
    }

    private record Quest(long id, int xp) {
    }
}
