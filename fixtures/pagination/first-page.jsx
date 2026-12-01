import { Pagination } from '@pathableai/react'

;<Pagination
  aria-label="Participant list pages"
  currentPage={1}
  totalPages={8}
  pageHref={(page) => `/participants?page=${page}`}
/>
