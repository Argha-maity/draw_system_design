package com.designboard.board;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

class BoardControllerTest {
    private final BoardRepository repo = mock(BoardRepository.class);
    private final BoardController controller = new BoardController(repo);
    private final Jwt token = Jwt.withTokenValue("t").header("alg", "HS256").subject("user-1").build();

    @Test
    void anotherUsersBoardIsNotFound() {
        when(repo.findByIdAndOwnerId("b1", "user-1")).thenReturn(Optional.empty());
        var e = assertThrows(ResponseStatusException.class, () -> controller.get(token, "b1"));
        assertEquals(HttpStatus.NOT_FOUND, e.getStatusCode());
    }

    @Test
    void staleVersionIsRejected() {
        Board board = new Board();
        board.setVersion(3L);
        when(repo.findByIdAndOwnerId("b1", "user-1")).thenReturn(Optional.of(board));
        var request = new BoardController.BoardRequest("x", List.of(), 2L);
        var e = assertThrows(ResponseStatusException.class, () -> controller.update(token, "b1", request));
        assertEquals(HttpStatus.CONFLICT, e.getStatusCode());
        verify(repo, never()).save(ArgumentMatchers.any(Board.class));
    }
}
