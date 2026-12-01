import { Pagination } from '@pathableai/react'

;<Pagination
  aria-label="Participant list pages"
  currentPage={10}
  totalPages={24}
  pageHref={(page) => `/participants?page=${page}`}
/>
