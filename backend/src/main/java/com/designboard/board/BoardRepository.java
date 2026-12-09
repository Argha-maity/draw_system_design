package com.designboard.board;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

public interface BoardRepository extends MongoRepository<Board, String> {
    /** Listing leaves out the drawing itself to keep the response small. */
    @Query(value = "{ 'ownerId': ?0 }", fields = "{ 'elements': 0 }", sort = "{ 'updatedAt': -1 }")
    List<Board> findSummaries(String ownerId);

    Optional<Board> findByIdAndOwnerId(String id, String ownerId);
}
