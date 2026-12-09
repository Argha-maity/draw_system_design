package com.designboard.board;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/boards")
public class BoardController {

    public record BoardRequest(
            @NotBlank @Size(max = 120) String name,
            @NotNull @Size(max = 5000) List<Map<String, Object>> elements,
            Long version) {}

    public record Summary(String id, String name, Instant updatedAt) {}

    public record BoardView(String id, String name, List<Map<String, Object>> elements,
                            Instant updatedAt, Long version) {}

    private final BoardRepository boards;

    public BoardController(BoardRepository boards) {
        this.boards = boards;
    }

    @GetMapping
    public List<Summary> list(@AuthenticationPrincipal Jwt token) {
        return boards.findSummaries(token.getSubject()).stream()
                .map(b -> new Summary(b.getId(), b.getName(), b.getUpdatedAt()))
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BoardView create(@AuthenticationPrincipal Jwt token, @Valid @RequestBody BoardRequest req) {
        Board board = new Board();
        board.setOwnerId(token.getSubject());
        return save(board, req);
    }

    @GetMapping("/{id}")
    public BoardView get(@AuthenticationPrincipal Jwt token, @PathVariable String id) {
        return view(owned(token, id));
    }

    @PutMapping("/{id}")
    public BoardView update(@AuthenticationPrincipal Jwt token, @PathVariable String id,
                            @Valid @RequestBody BoardRequest req) {
        Board board = owned(token, id);
        if (!Objects.equals(board.getVersion(), req.version())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Board was changed elsewhere");
        }
        return save(board, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt token, @PathVariable String id) {
        boards.delete(owned(token, id));
    }

    /** Someone else's board is reported as missing, so ids cannot be probed. */
    private Board owned(Jwt token, String id) {
        return boards.findByIdAndOwnerId(id, token.getSubject())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Board not found"));
    }

    private BoardView save(Board board, BoardRequest req) {
        board.setName(req.name().trim());
        board.setElements(req.elements());
        board.setUpdatedAt(Instant.now());
        return view(boards.save(board));
    }

    private static BoardView view(Board b) {
        return new BoardView(b.getId(), b.getName(), b.getElements(), b.getUpdatedAt(), b.getVersion());
    }
}
